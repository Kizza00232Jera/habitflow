const { Redis } = require('@upstash/redis')

const redis = new Redis({
  url: process.env.UPSTASH_REDIS_REST_URL,
  token: process.env.UPSTASH_REDIS_REST_TOKEN,
})

const PREFIX = 'habitflow:'

// Prefixed wrapper — all keys are namespaced to avoid collisions with other projects
const db = {
  hset: (key, value) => redis.hset(PREFIX + key, value),
  hgetall: (key) => redis.hgetall(PREFIX + key),
  del: (key) => redis.del(PREFIX + key),
  sadd: (key, ...members) => redis.sadd(PREFIX + key, ...members),
  srem: (key, ...members) => redis.srem(PREFIX + key, ...members),
  smembers: (key) => redis.smembers(PREFIX + key),
}

module.exports = db
