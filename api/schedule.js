const { Client } = require('@upstash/qstash')
const redis = require('./_redis')

const APP_URL = process.env.APP_URL || 'https://habitflow-omega.vercel.app'

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end()

  const { entries } = req.body
  if (!Array.isArray(entries) || entries.length === 0) {
    return res.status(400).json({ error: 'no entries' })
  }

  const qstash = new Client({ token: process.env.QSTASH_TOKEN })
  const scheduled = []

  for (const entry of entries) {
    if (!entry.fireTimestamp || !entry.endpoint || !entry.taskText) continue

    try {
      const result = await qstash.publishJSON({
        url: `${APP_URL}/api/notify`,
        notBefore: entry.fireTimestamp,
        retries: 3,
        body: {
          taskId: entry.taskId,
          taskText: entry.taskText,
          taskDate: entry.taskDate,
          offsetKey: entry.offsetKey,
          endpoint: entry.endpoint,
        },
      })
      await redis.sadd(`taskReminders:${entry.taskId}`, result.messageId)
      scheduled.push({ offsetKey: entry.offsetKey, messageId: result.messageId })
    } catch (err) {
      console.error('QStash schedule error:', err.message)
    }
  }

  return res.status(200).json({ ok: true, scheduled })
}
