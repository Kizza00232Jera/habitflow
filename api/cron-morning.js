const redis = require('./_redis')
const webpush = require('./_webpush')

module.exports = async function handler(req, res) {
  if (req.headers.authorization !== `Bearer ${process.env.CRON_SECRET}`) {
    return res.status(401).json({ error: 'unauthorized' })
  }

  const today = new Date().toISOString().split('T')[0]
  let sent = 0
  let failed = 0

  // Get all subscriber hashes
  const hashes = await redis.smembers('subscribers')
  if (!hashes || hashes.length === 0) {
    return res.status(200).json({ sent: 0, failed: 0, today })
  }

  // Get today's scheduled task reminders
  const scheduledKey = `scheduled:${today}`
  const scheduledMembers = await redis.smembers(scheduledKey)

  // Map endpoint → reminder entries for fast lookup
  const scheduledByEndpoint = {}
  for (const member of scheduledMembers) {
    try {
      const entry = JSON.parse(member)
      if (!scheduledByEndpoint[entry.endpoint]) {
        scheduledByEndpoint[entry.endpoint] = []
      }
      scheduledByEndpoint[entry.endpoint].push(entry)
    } catch { /* skip malformed */ }
  }

  // Process each subscriber
  for (const hash of hashes) {
    const record = await redis.hgetall(`subscriber:${hash}`)
    if (!record?.subscription) continue

    const subscription = typeof record.subscription === 'string'
      ? JSON.parse(record.subscription)
      : record.subscription

    const habits = Array.isArray(record.habits) ? record.habits : JSON.parse(record.habits || '[]')
    const scheduledReminders = scheduledByEndpoint[subscription.endpoint] || []

    // Send morning digest
    if (record.morningEnabled === true || record.morningEnabled === 'true') {
      const habitNames = habits.map((h) => h.name)
      let body = 'Time to check your habits for today.'
      if (habitNames.length > 0) {
        const preview = habitNames.slice(0, 3).join(', ')
        const extra = habitNames.length > 3 ? ` + ${habitNames.length - 3} more` : ''
        body = `Today: ${preview}${extra}`
      }

      try {
        await webpush.sendNotification(
          subscription,
          JSON.stringify({
            title: 'Good morning! 🌅',
            body,
            url: '/',
            tag: 'habitflow-morning',
          })
        )
        sent++
      } catch (err) {
        if (err.statusCode === 410 || err.statusCode === 404) {
          // Expired subscription — clean up
          await redis.del(`subscriber:${hash}`)
          await redis.srem('subscribers', hash)
        }
        failed++
      }
    }

    // Send individual task deadline reminders
    for (const reminder of scheduledReminders) {
      const labelMap = {
        '1week': '1 week away',
        '3days': '3 days away',
        'onday': 'due today',
      }
      const label = labelMap[reminder.reminder] || ''

      try {
        await webpush.sendNotification(
          subscription,
          JSON.stringify({
            title: `Task ${label} 📋`,
            body: reminder.taskText,
            url: '/',
            tag: `task-${reminder.taskId}-${reminder.reminder}`,
          })
        )
      } catch { /* non-fatal */ }
    }
  }

  // Clean up today's scheduled set
  if (scheduledMembers.length > 0) {
    await redis.del(scheduledKey)
  }

  return res.status(200).json({ sent, failed, today })
}
