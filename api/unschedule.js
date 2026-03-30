const redis = require('./_redis')

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end()

  const { taskId } = req.body
  if (!taskId) return res.status(400).json({ error: 'missing taskId' })

  // Scan the next 400 days and remove any entries matching taskId
  const today = new Date()
  for (let i = 0; i <= 400; i++) {
    const d = new Date(today)
    d.setDate(d.getDate() + i)
    const key = `scheduled:${d.toISOString().split('T')[0]}`

    const members = await redis.smembers(key)
    for (const member of members) {
      try {
        const entry = JSON.parse(member)
        if (entry.taskId === taskId) {
          await redis.srem(key, member)
        }
      } catch { /* skip malformed */ }
    }
  }

  return res.status(200).json({ ok: true })
}
