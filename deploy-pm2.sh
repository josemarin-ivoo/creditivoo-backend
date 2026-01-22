#!/bin/bash
echo "Building the project..."
npx tsc

echo "Generating Prisma client..."
npx prisma generate

echo "Running Prisma migrations..."
npx prisma migrate deploy

echo "Restarting the app with PM2..."
pm2 restart dacell-backend

echo "Deployment complete!"
