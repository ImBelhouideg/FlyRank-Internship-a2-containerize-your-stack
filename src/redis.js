const Redis = require('ioredis');

// A single shared Redis client, built from REDIS_URL in .env.
// Example: redis://redis:6379  (service name "redis" inside docker-compose)
const redis = new Redis(process.env.REDIS_URL || 'redis://localhost:6379', {
  // Don't crash the whole app if Redis is briefly unavailable at boot;
  // ioredis will keep retrying connections in the background.
  maxRetriesPerRequest: 3,
  lazyConnect: false,
});

redis.on('error', (err) => {
  console.error('Redis connection error:', err.message);
});

module.exports = redis;