const { Client } = require('@upstash/qstash')
const redis = require('./_redis')

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end()

  const { taskId } = req.body
  if (!taskId) return res.status(400).json({ error: 'missing taskId' })

  const messageIds = await redis.smembers(`taskReminders:${taskId}`)

  if (messageIds && messageIds.length > 0) {
    const qstash = new Client({ token: process.env.QSTASH_TOKEN })
    for (const msgId of messageIds) {
      await qstash.messages.delete(msgId).catch(() => {})
    }
    await redis.del(`taskReminders:${taskId}`)
  }

  return res.status(200).json({ ok: true })
}
