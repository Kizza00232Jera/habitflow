const redis = require('./_redis')
const webpush = require('./_webpush')

module.exports = async function handler(req, res) {
  if (req.headers.authorization !== `Bearer ${process.env.CRON_SECRET}`) {
    return res.status(401).json({ error: 'unauthorized' })
  }

  const hashes = await redis.smembers('subscribers')
  if (!hashes || hashes.length === 0) {
    return res.status(200).json({ sent: 0 })
  }

  let sent = 0

  for (const hash of hashes) {
    const record = await redis.hgetall(`subscriber:${hash}`)
    if (!record?.subscription) continue
    if (!(record.eveningEnabled === true || record.eveningEnabled === 'true')) continue

    const subscription = typeof record.subscription === 'string'
      ? JSON.parse(record.subscription)
      : record.subscription

    try {
      await webpush.sendNotification(
        subscription,
        JSON.stringify({
          title: 'Evening check-in 🌙',
          body: 'Did you complete your habits today?',
          url: '/',
          tag: 'habitflow-evening',
        })
      )
      sent++
    } catch (err) {
      if (err.statusCode === 410 || err.statusCode === 404) {
        await redis.del(`subscriber:${hash}`)
        await redis.srem('subscribers', hash)
      }
    }
  }

  return res.status(200).json({ sent })
}
