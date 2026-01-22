import cron from "node-cron";
import { PaymentService } from "@modules/payment/payment.service";

export const setupCronJobs = () => {
  const timezone = "America/Caracas";

  // Set Scheduled to Pending
  cron.schedule(
    "0 1 * * *",
    async () => {
      try {
        await PaymentService.setScheduledPaymentsToPending();
      } catch (error) {
        console.error("Error in cron job", error);
      }
    },
    { timezone }
  );

  // Set Pending to Overdue
  cron.schedule(
    "40 23 * * *",
    async () => {
      try {
        await PaymentService.setPendingPaymentsToOverdue();
      } catch (error) {
        console.error("Error marking payments as PASS_DUE", error);
      }
    },
    { timezone }
  );

  // Payment Reminder - 3 days before (9 AM)
  cron.schedule(
    "0 9 * * *",
    async () => {
      try {
        await PaymentService.sendPaymentReminder3DaysBefore();
      } catch (error) {
        console.error("Error sending 3 days reminder", error);
      }
    },
    { timezone }
  );

  // Payment Reminder - 2 days before (9 AM)
  cron.schedule(
    "0 9 * * *",
    async () => {
      try {
        await PaymentService.sendPaymentReminder2DaysBefore();
      } catch (error) {
        console.error("Error sending 2 days reminder", error);
      }
    },
    { timezone }
  );

  // Payment Reminder - 1 day before (9 AM)
  cron.schedule(
    "0 9 * * *",
    async () => {
      try {
        await PaymentService.sendPaymentReminder1DayBefore();
      } catch (error) {
        console.error("Error sending 1 day reminder", error);
      }
    },
    { timezone }
  );

  // Payment Reminder - Same day morning (9 AM)
  cron.schedule(
    "0 9 * * *",
    async () => {
      try {
        await PaymentService.sendPaymentReminderSameDayMorning();
      } catch (error) {
        console.error("Error sending same day morning reminder", error);
      }
    },
    { timezone }
  );

  cron.schedule(
    "0 20 * * *",
    async () => {
      try {
        await PaymentService.sendPaymentReminderSameDayEvening();
      } catch (error) {
        console.error("Error sending same day evening reminder", error);
      }
    },
    { timezone }
  );

  // cron.schedule(
  //   "*/15 * * * *",
  //   async () => {
  //     try {
  //       const purchaseService = new PurchaseService();
  //       await purchaseService.updatePurchasesStatusToCompleted();
  //     } catch (error) {
  //       console.error("Error updating purchases status to completed", error);
  //     }
  //   },
  //   { timezone }
  // );
};
