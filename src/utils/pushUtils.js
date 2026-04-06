import { calcFireTimestamp } from './reminderUtils'

const VAPID_PUBLIC_KEY = import.meta.env.VITE_VAPID_PUBLIC_KEY

function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4)
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/')
  const rawData = atob(base64)
  return Uint8Array.from([...rawData].map((char) => char.charCodeAt(0)))
}

export function isPushSupported() {
  return 'serviceWorker' in navigator && 'PushManager' in window
}

export async function getCurrentSubscription() {
  if (!isPushSupported()) return null
  try {
    const registration = await navigator.serviceWorker.ready
    return registration.pushManager.getSubscription()
  } catch {
    return null
  }
}

/**
 * Request browser permission + subscribe to push + register with server.
 */
export async function subscribeUser({ morningEnabled = true, eveningEnabled = true, habits = [] }) {
  if (!isPushSupported()) {
    return { success: false, error: 'push_not_supported' }
  }
  if (!VAPID_PUBLIC_KEY) {
    return { success: false, error: 'vapid_not_configured' }
  }

  try {
    const permission = await Notification.requestPermission()
    if (permission !== 'granted') {
      return { success: false, error: 'permission_denied' }
    }

    const registration = await navigator.serviceWorker.ready
    const subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY),
    })

    const enabledHabits = habits
      .filter((h) => h.reminderEnabled && !h.archivedAt)
      .map((h) => ({ id: h.id, name: h.name }))

    const res = await fetch('/api/subscribe', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        subscription: subscription.toJSON(),
        morningEnabled,
        eveningEnabled,
        habits: enabledHabits,
      }),
    })

    if (!res.ok) throw new Error(`subscribe failed: ${res.status}`)
    return { success: true, subscription: subscription.toJSON() }
  } catch (err) {
    return { success: false, error: err.message }
  }
}

/**
 * Unsubscribe this device from push and remove from server.
 */
export async function unsubscribeUser() {
  if (!isPushSupported()) return { success: false }

  try {
    const registration = await navigator.serviceWorker.ready
    const subscription = await registration.pushManager.getSubscription()
    if (!subscription) return { success: true }

    await fetch('/api/subscribe', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ endpoint: subscription.endpoint }),
    }).catch(() => {})

    await subscription.unsubscribe()
    return { success: true }
  } catch (err) {
    return { success: false, error: err.message }
  }
}

/**
 * Re-register the subscription with updated habit list.
 * Called on app load to keep server in sync.
 */
export async function refreshSubscription({ morningEnabled, eveningEnabled, habits = [] }) {
  const subscription = await getCurrentSubscription()
  if (!subscription) return

  const enabledHabits = habits
    .filter((h) => h.reminderEnabled && !h.archivedAt)
    .map((h) => ({ id: h.id, name: h.name }))

  fetch('/api/subscribe', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      subscription: subscription.toJSON(),
      morningEnabled,
      eveningEnabled,
      habits: enabledHabits,
    }),
  }).catch(() => {})
}

/**
 * Schedule task reminders via QStash.
 * Each reminder is an offset key ('15min', '1hour', etc.) — the fire timestamp
 * is calculated from taskDate + startTime here on the client in local timezone.
 */
export async function scheduleTaskReminders({ taskId, taskText, taskDate, startTime, reminders }) {
  if (!reminders || reminders.length === 0 || !taskDate) return

  const subscription = await getCurrentSubscription()
  if (!subscription) return

  const now = Date.now()
  const entries = []

  for (const offsetKey of reminders) {
    const fireTimestamp = calcFireTimestamp(taskDate, startTime || null, offsetKey)
    if (!fireTimestamp || fireTimestamp * 1000 <= now) continue

    entries.push({
      taskId,
      taskText,
      taskDate,
      offsetKey,
      fireTimestamp,
      endpoint: subscription.endpoint,
    })
  }

  if (entries.length === 0) return

  fetch('/api/schedule', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ entries }),
  }).catch(() => {})
}

/**
 * Cancel all scheduled QStash reminders for a task.
 */
export async function unscheduleTaskReminders(taskId) {
  if (!taskId) return
  fetch('/api/unschedule', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ taskId }),
  }).catch(() => {})
}
