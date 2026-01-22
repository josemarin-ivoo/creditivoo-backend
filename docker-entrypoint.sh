#!/bin/sh
set -e

echo "🚀 Starting application initialization..."

# Wait for database to be ready
# Since docker-compose depends_on with condition: service_healthy already waits,
# we just do a simple port check as a safety measure
echo "⏳ Verifying database connection..."
DB_HOST=${DB_HOST:-db}

# Use a simple TCP connection check
# The healthcheck in docker-compose.yml already ensures the DB is ready
until nc -z "$DB_HOST" 5432 2>/dev/null; do
  echo "   Database port is not open yet - sleeping"
  sleep 1
done

echo "✅ Database is ready!"

# Generate Prisma Client (in case schema changed)
echo "📦 Generating Prisma Client..."
if ! npx prisma generate; then
  echo "❌ Prisma generate failed!"
  exit 1
fi
echo "✅ Prisma Client generated successfully"

# Generate custom Prisma types
echo "📝 Generating custom Prisma types..."
if ! npm run generate:types; then
  echo "❌ Custom types generation failed!"
  exit 1
fi
echo "✅ Custom Prisma types generated successfully"

# Run database migrations
echo "🔄 Running database migrations..."
npx prisma migrate deploy || echo "⚠️  Migration failed or no migrations to run"

echo "✨ Initialization complete!"

# Execute the main command
exec "$@"

