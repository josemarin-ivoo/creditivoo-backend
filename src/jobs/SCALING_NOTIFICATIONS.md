# Scaling Notification System for Large User Volumes

## Overview

This document outlines a comprehensive plan to scale the current notification system to handle thousands of users efficiently. The current implementation processes notifications synchronously, which will become a bottleneck as the user base grows.

## Current Implementation Analysis

### Existing Cron Jobs

1. **Set Scheduled to Pending** (`0 1 * * *`)
   - Executes at 1:00 AM daily
   - Calls `PaymentService.setScheduledPaymentsToPending()`
   - Updates payment statuses in bulk

2. **Set Pending to Overdue** (`40 23 * * *`)
   - Executes at 11:40 PM daily
   - Calls `PaymentService.setPendingPaymentsToOverdue()`
   - Marks payments as `PASS_DUE` and sends notifications

3. **Payment Reminders** (Multiple schedules at 9:00 AM)
   - 3 days before
   - 2 days before
   - 1 day before
   - Same day morning
   - Same day evening (8:00 PM)

### Current Limitations

1. **Synchronous Processing**: All notifications are sent in a single blocking operation
2. **No Batching**: Processes all users at once without chunking
3. **No Rate Limiting**: No protection against Firebase API rate limits
4. **Memory Constraints**: Loads all payment records into memory at once
5. **No Retry Mechanism**: Failed notifications are not retried
6. **No Progress Tracking**: Cannot monitor job progress or resume from failures
7. **Database Load**: Multiple queries per user without optimization

## Proposed Architecture

### Phase 1: Batch Processing

#### 1.1. Implement Chunking in Repository Layer

**Current Issue**: `getPaymentsDueInDays()` loads all records at once.

**Solution**: Add pagination support with cursor-based iteration.

```typescript
// PaymentRepository
static async getPaymentsDueInDaysPaginated(
  daysFromNow: number,
  limit: number = 1000,
  cursor?: number
): Promise<{
  payments: Payment[];
  nextCursor: number | null;
}> {
  const targetDate = moment().tz("America/Caracas").add(daysFromNow, "days");
  const startOfDay = targetDate.startOf("day").toDate();
  const endOfDay = targetDate.endOf("day").toDate();

  const payments = await prisma.payment.findMany({
    where: {
      status: {
        in: [PaymentStatus.PENDING, PaymentStatus.SCHEDULED],
      },
      paymentDate: {
        gte: startOfDay,
        lte: endOfDay,
      },
      ...(cursor && { id: { gt: cursor } }),
    },
    take: limit,
    orderBy: { id: "asc" },
    include: {
      purchase: true,
      user: true,
    },
  });

  const nextCursor = payments.length === limit 
    ? payments[payments.length - 1].id 
    : null;

  return { payments, nextCursor };
}
```

#### 1.2. Process in Batches

**Current Issue**: `sendPaymentReminder()` uses `Promise.all()` for all users.

**Solution**: Process users in smaller batches (e.g., 100 users per batch).

```typescript
// NotificationService
private static async sendPaymentReminderBatched(
  purchaseIds: number[],
  title: string,
  body: string,
  notificationType: string,
  batchSize: number = 100
) {
  // Get unique user IDs
  const purchases = await Promise.all(
    purchaseIds.map((id) => PurchaseRepository.getPurchaseById(id))
  );
  
  const userIds = [
    ...new Set(purchases.filter((p) => p && p.userId).map((p) => p.userId)),
  ];

  const results = {
    total: userIds.length,
    successful: 0,
    failed: 0,
    batches: 0,
  };

  // Process in batches
  for (let i = 0; i < userIds.length; i += batchSize) {
    const batch = userIds.slice(i, i + batchSize);
    
    const batchResults = await Promise.allSettled(
      batch.map((userId) =>
        this.sendToUser(userId, { title, body }, { notificationType })
      )
    );

    results.successful += batchResults.filter(
      (r) => r.status === "fulfilled"
    ).length;
    results.failed += batchResults.filter(
      (r) => r.status === "rejected"
    ).length;
    results.batches++;

    // Add delay between batches to avoid rate limiting
    if (i + batchSize < userIds.length) {
      await new Promise((resolve) => setTimeout(resolve, 1000)); // 1 second delay
    }
  }

  return results;
}
```

### Phase 2: Job Queue System (BullMQ)

#### 2.1. Setup Redis and BullMQ

**Dependencies**:
```bash
npm install bullmq ioredis
```

**Configuration**:
```typescript
// src/config/queue.config.ts
import { Queue, Worker, QueueOptions } from 'bullmq';
import Redis from 'ioredis';

const redisConnection = new Redis({
  host: process.env.REDIS_HOST || 'localhost',
  port: parseInt(process.env.REDIS_PORT || '6379'),
  password: process.env.REDIS_PASSWORD,
  maxRetriesPerRequest: null,
});

export const notificationQueue = new Queue('notifications', {
  connection: redisConnection,
  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 2000,
    },
    removeOnComplete: {
      age: 24 * 3600, // Keep completed jobs for 24 hours
      count: 1000,
    },
    removeOnFail: {
      age: 7 * 24 * 3600, // Keep failed jobs for 7 days
    },
  },
});
```

#### 2.2. Convert Cron Jobs to Queue Jobs

**Current Approach**: Direct service calls from cron jobs.

**New Approach**: Cron jobs enqueue jobs to process later.

```typescript
// src/jobs/cron-jobs.ts
import cron from "node-cron";
import { notificationQueue } from "@config/queue.config";

export const setupCronJobs = () => {
  const timezone = "America/Caracas";

  // Set Scheduled to Pending
  cron.schedule("0 1 * * *", async () => {
    try {
      await PaymentService.setScheduledPaymentsToPending();
    } catch (error) {
      console.error("Error in cron job", error);
    }
  }, { timezone });

  // Set Pending to Overdue
  cron.schedule("40 23 * * *", async () => {
    try {
      await notificationQueue.add(
        'process-overdue-payments',
        { type: 'overdue-payments' },
        {
          priority: 1, // High priority
          jobId: `overdue-${Date.now()}`,
        }
      );
    } catch (error) {
      console.error("Error enqueueing overdue payments job", error);
    }
  }, { timezone });

  // Payment Reminder - 3 days before (9 AM)
  cron.schedule("0 9 * * *", async () => {
    try {
      await notificationQueue.add(
        'payment-reminder',
        { days: 3, reminderType: '3_DAYS_BEFORE' },
        { jobId: `reminder-3d-${Date.now()}` }
      );
    } catch (error) {
      console.error("Error enqueueing 3 days reminder", error);
    }
  }, { timezone });

  // Similar for other reminders...
};
```

#### 2.3. Create Worker to Process Queue

```typescript
// src/workers/notification.worker.ts
import { Worker, Job } from 'bullmq';
import { notificationQueue } from '@config/queue.config';
import { PaymentService } from '@modules/payment/payment.service';
import { NotificationService } from '@modules/notification/notification.service';

const worker = new Worker(
  'notifications',
  async (job: Job) => {
    const { type, data } = job.data;

    switch (type) {
      case 'overdue-payments':
        return await processOverduePayments(job);
      
      case 'payment-reminder':
        return await processPaymentReminder(job, data);
      
      default:
        throw new Error(`Unknown job type: ${type}`);
    }
  },
  {
    connection: notificationQueue.connection,
    concurrency: 5, // Process 5 jobs simultaneously
    limiter: {
      max: 100, // Max 100 jobs
      duration: 1000, // per second
    },
  }
);

async function processOverduePayments(job: Job) {
  const batchSize = 500;
  let cursor: number | undefined;
  let totalProcessed = 0;

  do {
    const { payments, nextCursor } = 
      await PaymentRepository.getPaymentsDueInDaysPaginated(0, batchSize, cursor);

    if (payments.length === 0) break;

    const purchaseIds = payments.map((p) => p.purchaseId);
    
    // Process in smaller batches
    await NotificationService.sendPaymentDateHasPassedAndLockBatched(purchaseIds);

    cursor = nextCursor || undefined;
    totalProcessed += payments.length;

    // Update job progress
    await job.updateProgress((totalProcessed / (totalProcessed + (nextCursor ? 1 : 0))) * 100);
  } while (cursor);

  return { processed: totalProcessed };
}

async function processPaymentReminder(job: Job, data: { days: number; reminderType: string }) {
  const batchSize = 1000;
  let cursor: number | undefined;
  let totalProcessed = 0;

  do {
    const { payments, nextCursor } = 
      await PaymentRepository.getPaymentsDueInDaysPaginated(data.days, batchSize, cursor);

    if (payments.length === 0) break;

    const purchaseIds = payments.map((p) => p.purchaseId);
    
    // Call appropriate reminder method based on reminderType
    await NotificationService.sendPaymentReminderBatched(
      purchaseIds,
      data.reminderType
    );

    cursor = nextCursor || undefined;
    totalProcessed += payments.length;

    await job.updateProgress((totalProcessed / (totalProcessed + (nextCursor ? 1 : 0))) * 100);
  } while (cursor);

  return { processed: totalProcessed };
}
```

### Phase 3: Firebase Batch Messaging

#### 3.1. Use Firebase Multicast API

**Current Issue**: Sends one notification per API call.

**Solution**: Use `sendMulticast()` to send up to 500 notifications per request.

```typescript
// NotificationService
static async sendToUsersBatched(
  userIds: number[],
  notification: {
    title: string;
    body: string;
    data?: Record<string, string>;
  },
  options?: {
    notificationType?: string;
    batchSize?: number;
  }
) {
  const batchSize = options?.batchSize || 500; // Firebase limit
  const results = {
    total: 0,
    successful: 0,
    failed: 0,
  };

  for (let i = 0; i < userIds.length; i += batchSize) {
    const batchUserIds = userIds.slice(i, i + batchSize);
    
    // Get FCM tokens for batch
    const tokensByUser = await Promise.all(
      batchUserIds.map(async (userId) => {
        const tokens = await UserFcmTokenRepository.findActiveTokensByUserId(userId);
        return { userId, tokens: tokens.map((t) => t.token) };
      })
    );

    // Flatten tokens array and track user mapping
    const tokens: string[] = [];
    const tokenToUserMap = new Map<string, number>();
    
    tokensByUser.forEach(({ userId, tokens: userTokens }) => {
      userTokens.forEach((token) => {
        tokens.push(token);
        tokenToUserMap.set(token, userId);
      });
    });

    if (tokens.length === 0) continue;

    try {
      const messaging = admin.messaging(firebaseApp);
      const message: admin.messaging.MulticastMessage = {
        notification: {
          title: notification.title,
          body: notification.body,
        },
        data: notification.data
          ? Object.fromEntries(
              Object.entries(notification.data).map(([k, v]) => [k, String(v)])
            )
          : undefined,
        tokens,
      };

      const response = await messaging.sendMulticast(message);

      // Process results
      response.responses.forEach((resp, idx) => {
        const token = tokens[idx];
        const userId = tokenToUserMap.get(token);
        
        if (resp.success) {
          results.successful++;
          // Update lastUsedAt for token
          UserFcmTokenRepository.updateToken(token, {
            lastUsedAt: new Date(),
          });
        } else {
          results.failed++;
          // Handle errors (deactivate invalid tokens)
          if (
            resp.error?.code === 'messaging/invalid-registration-token' ||
            resp.error?.code === 'messaging/registration-token-not-registered'
          ) {
            UserFcmTokenRepository.deactivateToken(token);
          }
        }

        // Create notification record
        NotificationRepository.create({
          userId: userId || 0,
          title: notification.title,
          body: notification.body,
          data: notification.data,
          status: resp.success ? NotificationStatus.SENT : NotificationStatus.FAILED,
          notificationType: options?.notificationType,
        });
      });

      results.total += tokens.length;

      // Rate limiting: wait between batches
      if (i + batchSize < userIds.length) {
        await new Promise((resolve) => setTimeout(resolve, 2000));
      }
    } catch (error) {
      console.error(`[FCM] Error sending batch ${i / batchSize}:`, error);
      results.failed += tokens.length;
    }
  }

  return results;
}
```

### Phase 4: Database Optimization

#### 4.1. Add Database Indexes

```sql
-- Add indexes for payment queries
CREATE INDEX CONCURRENTLY idx_payment_status_date 
ON "Payment" (status, "paymentDate") 
WHERE status IN ('PENDING', 'SCHEDULED');

CREATE INDEX CONCURRENTLY idx_payment_date 
ON "Payment" ("paymentDate");

-- Add index for FCM tokens
CREATE INDEX CONCURRENTLY idx_user_fcm_token_user_active 
ON "UserFcmToken" ("userId", "isActive");

-- Add index for notifications
CREATE INDEX CONCURRENTLY idx_notification_user_created 
ON "Notification" ("userId", "createdAt");
```

#### 4.2. Optimize Queries

**Current Issue**: `getPurchaseById()` is called for each purchase individually.

**Solution**: Batch fetch purchases.

```typescript
// PurchaseRepository
static async getPurchasesByIds(ids: number[]): Promise<Purchase[]> {
  return prisma.purchase.findMany({
    where: {
      id: { in: ids },
    },
    include: {
      user: true,
    },
  });
}
```

### Phase 5: Monitoring and Observability

#### 5.1. Add Job Metrics

```typescript
// src/utils/metrics.ts
import { Counter, Histogram, Gauge } from 'prom-client';

export const notificationMetrics = {
  jobsProcessed: new Counter({
    name: 'notification_jobs_processed_total',
    help: 'Total number of notification jobs processed',
    labelNames: ['type', 'status'],
  }),
  
  notificationsSent: new Counter({
    name: 'notifications_sent_total',
    help: 'Total number of notifications sent',
    labelNames: ['type', 'status'],
  }),
  
  jobDuration: new Histogram({
    name: 'notification_job_duration_seconds',
    help: 'Duration of notification jobs in seconds',
    labelNames: ['type'],
    buckets: [1, 5, 10, 30, 60, 120, 300],
  }),
  
  queueSize: new Gauge({
    name: 'notification_queue_size',
    help: 'Current size of notification queue',
    labelNames: ['queue'],
  }),
};
```

#### 5.2. Add Logging

```typescript
// Enhanced logging with structured data
logger.info('Payment reminder job started', {
  type: 'payment-reminder',
  days: 3,
  batchSize: 1000,
  timestamp: new Date().toISOString(),
});

logger.info('Batch processed', {
  batchNumber: 1,
  processed: 500,
  successful: 485,
  failed: 15,
  duration: 1250, // ms
});
```

## Implementation Roadmap

### Week 1: Foundation
- [ ] Setup Redis infrastructure
- [ ] Install BullMQ dependencies
- [ ] Create queue configuration
- [ ] Add database indexes
- [ ] Implement pagination in repositories

### Week 2: Batch Processing
- [ ] Implement batched notification methods
- [ ] Update `NotificationService` with batch processing
- [ ] Add Firebase multicast support
- [ ] Test with small batches

### Week 3: Queue Integration
- [ ] Create notification worker
- [ ] Convert cron jobs to queue jobs
- [ ] Implement job processing logic
- [ ] Add error handling and retries

### Week 4: Monitoring & Optimization
- [ ] Add metrics collection
- [ ] Implement monitoring dashboards
- [ ] Performance testing
- [ ] Tune batch sizes and concurrency

### Week 5: Production Deployment
- [ ] Deploy to staging environment
- [ ] Monitor performance
- [ ] Gradual rollout to production
- [ ] Documentation updates

## Performance Targets

### Current Performance (Estimated)
- **Notifications per second**: ~10-50 (limited by sequential processing)
- **Job execution time**: 5-30 minutes for 10,000 users
- **Database queries**: O(n) where n = number of users
- **Memory usage**: High (loads all records)

### Target Performance
- **Notifications per second**: 500-1000 (with batching and queues)
- **Job execution time**: 2-5 minutes for 10,000 users
- **Database queries**: Optimized with pagination and indexing
- **Memory usage**: Low (processes in chunks)

## Best Practices

### 1. Batch Size Guidelines
- **Database queries**: 1000-5000 records per batch
- **Notification batches**: 100-500 users per batch
- **Firebase multicast**: Up to 500 tokens per request
- **Worker concurrency**: 3-10 concurrent jobs

### 2. Rate Limiting
- **Firebase**: 1000 messages/second (approximate)
- **Database**: Monitor connection pool usage
- **Redis**: Monitor memory and CPU usage

### 3. Error Handling
- **Retry failed notifications**: Exponential backoff
- **Deactivate invalid tokens**: Automatic cleanup
- **Log all errors**: Structured logging for debugging
- **Alert on high failure rates**: Set up monitoring alerts

### 4. Monitoring
- **Queue depth**: Monitor job backlog
- **Processing time**: Track job duration
- **Success/failure rates**: Track notification delivery
- **Resource usage**: Monitor CPU, memory, database connections

## Migration Strategy

### Phase 1: Parallel Running
- Keep existing cron jobs active
- Run new queue-based system in parallel
- Compare results and performance
- Monitor for issues

### Phase 2: Gradual Migration
- Migrate one cron job at a time
- Start with lowest priority reminders
- Gradually migrate high-priority jobs
- Monitor system stability

### Phase 3: Full Migration
- Disable old cron jobs
- Switch to queue-based system entirely
- Remove old code paths
- Update documentation

## Considerations for Thousands of Users

### Scaling Limits

1. **Firebase Limits**
   - 500 tokens per multicast message
   - ~1000 messages/second (approximate)
   - Consider Firebase Cloud Messaging HTTP v1 API for higher limits

2. **Database Limits**
   - Connection pool size: 20-50 connections
   - Query timeout: Set appropriate timeouts
   - Index maintenance: Monitor index bloat

3. **Redis Limits**
   - Memory usage: Monitor queue size
   - Connection limits: Configure connection pooling
   - Persistence: Configure AOF or RDB for reliability

### Horizontal Scaling

If single server is insufficient:
- **Multiple workers**: Run multiple worker processes
- **Separate Redis instance**: Dedicated Redis for queues
- **Load balancing**: Distribute cron jobs across servers
- **Database read replicas**: Use read replicas for queries

## Conclusion

By implementing batch processing, job queues, Firebase multicast API, and proper monitoring, the notification system can scale to handle thousands of users efficiently. The key is to process notifications asynchronously in manageable batches while respecting API rate limits and database constraints.

