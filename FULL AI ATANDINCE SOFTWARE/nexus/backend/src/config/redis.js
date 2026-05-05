import Redis from 'ioredis'

let redis

export async function connectRedis() {
  try {
    redis = new Redis(process.env.REDIS_URL || 'redis://localhost:6379', {
      maxRetriesPerRequest: 3,
      lazyConnect: true
    })
    await redis.connect()
    console.log('✅ Redis connected')
  } catch (error) {
    console.warn('⚠️  Redis unavailable — running without cache/pub-sub:', error.message)
    redis = null
  }
}

export function getRedis() { return redis }
