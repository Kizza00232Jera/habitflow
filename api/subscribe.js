const redis = require('./_redis')
const crypto = require('crypto')

function endpointHash(endpoint) {
  return crypto.createHash('sha256').update(endpoint).digest('hex').slice(0, 16)
}

module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Methods', 'POST, DELETE, OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type')

  if (req.method === 'OPTIONS') return res.status(200).end()

  if (req.method === 'POST') {
    const { subscription, morningEnabled, eveningEnabled, habits } = req.body
    if (!subscription?.endpoint) {
      return res.status(400).json({ error: 'missing subscription' })
    }

    const hash = endpointHash(subscription.endpoint)
    await redis.hset(`subscriber:${hash}`, {
      subscription: JSON.stringify(subscription),
      morningEnabled: !!morningEnabled,
      eveningEnabled: !!eveningEnabled,
      habits: JSON.stringify(habits || []),
      updatedAt: new Date().toISOString(),
    })
    await redis.sadd('subscribers', hash)

    return res.status(200).json({ ok: true, hash })
  }

  if (req.method === 'DELETE') {
    const { endpoint } = req.body
    if (!endpoint) return res.status(400).json({ error: 'missing endpoint' })

    const hash = endpointHash(endpoint)
    await redis.del(`subscriber:${hash}`)
    await redis.srem('subscribers', hash)

    return res.status(200).json({ ok: true })
  }

  return res.status(405).json({ error: 'method not allowed' })
}
