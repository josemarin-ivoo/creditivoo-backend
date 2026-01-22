#!/bin/bash

echo "Pulling latest changes from Git..."
git pull origin main  # Adjust branch as needed

echo "Installing dependencies..."
npm install

echo "Building the project..."
npx tsc

echo "Restarting the app with PM2..."
pm2 restart dacell-backend

echo "Deployment complete!"
