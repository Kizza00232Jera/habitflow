const { Receiver } = require('@upstash/qstash')
const webpush = require('./_webpush')
const redis = require('./_redis')
const crypto = require('crypto')

// Disable Vercel body parser so we can read raw body for HMAC verification
module.exports.config = { api: { bodyParser: false } }

function endpointHash(endpoint) {
  return crypto.createHash('sha256').update(endpoint).digest('hex').slice(0, 16)
}

function getRawBody(req) {
  return new Promise((resolve, reject) => {
    let data = ''
    req.on('data', (chunk) => { data += chunk })
    req.on('end', () => resolve(data))
    req.on('error', reject)
  })
}

const LABEL_MAP = {
  '15min':   '15 minutes',
  '1hour':   '1 hour',
  '3hours':  '3 hours',
  '1day':    '1 day',
  'morning': 'today',
  '2days':   '2 days',
  '3days':   '3 days',
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end()

  const rawBody = await getRawBody(req)
  const signature = req.headers['upstash-signature']

  // Verify QStash signature
  try {
    const receiver = new Receiver({
      currentSigningKey: process.env.QSTASH_CURRENT_SIGNING_KEY,
      nextSigningKey: process.env.QSTASH_NEXT_SIGNING_KEY,
    })
    await receiver.verify({
      signature,
      body: rawBody,
      url: `https://${req.headers.host}/api/notify`,
    })
  } catch {
    return res.status(401).json({ error: 'invalid signature' })
  }

  const { taskId, taskText, taskDate, offsetKey, endpoint } = JSON.parse(rawBody)

  // Look up subscriber by endpoint hash
  const hash = endpointHash(endpoint)
  const record = await redis.hgetall(`subscriber:${hash}`)
  if (!record?.subscription) {
    return res.status(200).json({ ok: true, skipped: 'no subscriber' })
  }

  const subscription = typeof record.subscription === 'string'
    ? JSON.parse(record.subscription)
    : record.subscription

  // Build notification
  const label = LABEL_MAP[offsetKey] || ''
  const title = label === 'today' ? 'Task reminder for today' : `Task in ${label}`

  try {
    await webpush.sendNotification(
      subscription,
      JSON.stringify({
        title,
        body: taskText,
        url: '/',
        tag: `task-${taskId}-${offsetKey}`,
      })
    )
  } catch (err) {
    if (err.statusCode === 410 || err.statusCode === 404) {
      // Expired subscription — clean up
      await redis.del(`subscriber:${hash}`)
      await redis.srem('subscribers', hash)
    }
  }

  return res.status(200).json({ ok: true })
}
