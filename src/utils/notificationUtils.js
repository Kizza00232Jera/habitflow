export async function requestPermission() {
  if (!('Notification' in window)) return false
  const result = await Notification.requestPermission()
  return result === 'granted'
}

export function isPermissionGranted() {
  if (!('Notification' in window)) return false
  return Notification.permission === 'granted'
}

let morningTimer = null
let eveningTimer = null

export function scheduleDailyNotification(timeString, buildMessage, timerRef) {
  const [hours, minutes] = timeString.split(':').map(Number)
  const now = new Date()
  const next = new Date()
  next.setHours(hours, minutes, 0, 0)
  if (next <= now) next.setDate(next.getDate() + 1)

  const delay = next - now
  return setTimeout(() => {
    const { title, body } = buildMessage()
    new Notification(title, { body, icon: '/icon-192.png' })
    // Reschedule for next day
    scheduleDailyNotification(timeString, buildMessage, timerRef)
  }, delay)
}

export function scheduleMorningNotification(timeString, habitCount, taskCount) {
  if (morningTimer) clearTimeout(morningTimer)
  morningTimer = scheduleDailyNotification(timeString, () => ({
    title: 'Good morning!',
    body: `You have ${habitCount} habits and ${taskCount} tasks today.`,
  }))
}

export function scheduleEveningNotification(timeString, incompleteCount) {
  if (eveningTimer) clearTimeout(eveningTimer)
  eveningTimer = scheduleDailyNotification(timeString, () => ({
    title: 'Evening check-in',
    body: incompleteCount > 0
      ? `You have ${incompleteCount} incomplete tasks. Tap to review.`
      : 'All done for today!',
  }))
}

export function clearNotificationTimers() {
  if (morningTimer) clearTimeout(morningTimer)
  if (eveningTimer) clearTimeout(eveningTimer)
  morningTimer = null
  eveningTimer = null
}
