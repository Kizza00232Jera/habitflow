const redis = require('./_redis')

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end()

  const { entries } = req.body
  if (!Array.isArray(entries) || entries.length === 0) {
    return res.status(400).json({ error: 'no entries' })
  }

  for (const entry of entries) {
    if (!entry.fireDate || !entry.endpoint || !entry.taskText) continue
    await redis.sadd(`scheduled:${entry.fireDate}`, JSON.stringify(entry))
  }

  return res.status(200).json({ ok: true })
}
