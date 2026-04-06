const redis = require('./_redis')

module.exports = async function handler(req, res) {
  if (req.headers.authorization !== `Bearer ${process.env.CRON_SECRET}`) {
    return res.status(401).json({ error: 'unauthorized' })
  }

  const hashes = await redis.smembers('subscribers')
  const subscribers = []

  for (const hash of hashes || []) {
    const record = await redis.hgetall(`subscriber:${hash}`)
    subscribers.push({ hash, record })
  }

  return res.status(200).json({ hashes, subscribers })
}
