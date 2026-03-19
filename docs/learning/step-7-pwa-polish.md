# Step 7 — PWA, Settings & Polish

## What We Built

- **Settings page** with all app configuration
- **Notification scheduling** for morning/evening reminders
- **PWA icon** (SVG) for installability
- **Export/clear data** for data management

---

## Settings Page

The Settings page manages all user preferences, stored in the `appSettings` table via Dexie.

### Toggle Pattern

Custom toggle switch without any library:

```jsx
<div className={`w-10 h-6 rounded-full flex items-center ${
  enabled ? 'bg-accent justify-end' : 'bg-border justify-start'
}`}>
  <div className="w-5 h-5 bg-white rounded-full mx-0.5" />
</div>
```

The trick: `justify-end` vs `justify-start` moves the white circle to the right or left side of the track.

---

## Notifications

Web notifications require explicit user permission:

```js
const result = await Notification.requestPermission()
// result: 'granted', 'denied', or 'default'
```

### Scheduling

We use `setTimeout` chains — not `setInterval`:

```js
function scheduleDailyNotification(timeString, buildMessage) {
  const [hours, minutes] = timeString.split(':').map(Number)
  const next = new Date()
  next.setHours(hours, minutes, 0, 0)
  if (next <= now) next.setDate(next.getDate() + 1) // tomorrow

  setTimeout(() => {
    new Notification(title, { body })
    scheduleDailyNotification(...) // reschedule for next day
  }, next - now)
}
```

**Why setTimeout over setInterval:** `setInterval` drifts over time and doesn't handle the "next occurrence" logic. `setTimeout` calculates the exact delay to the target time.

**Limitation:** These timers only work while the app is open. For true background notifications on mobile, you'd need a service worker with the Push API.

---

## Data Export

Export reads all Dexie tables atomically and downloads as JSON:

```js
const data = {
  habits: await db.habits.toArray(),
  habitCompletions: await db.habitCompletions.toArray(),
  tasks: await db.tasks.toArray(),
  movementLog: await db.movementLog.toArray(),
  appSettings: await db.appSettings.toArray(),
}
const blob = new Blob([JSON.stringify(data, null, 2)])
// Trigger download via hidden <a> element
```

## Clear Data

Uses `db.delete()` which removes the entire IndexedDB database, then reloads the page. The seed function will recreate defaults on next load.

---

## PWA Icon

SVG icons work for PWA manifests and scale to any size. The manifest declares:

```js
icons: [
  { src: '/icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
  { src: '/icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'maskable' },
]
```

`purpose: 'maskable'` tells Android to apply its adaptive icon mask to the SVG.

---

## Files Created/Modified

| File | Purpose |
|---|---|
| `src/pages/SettingsPage.jsx` | Full settings page |
| `src/utils/notificationUtils.js` | Notification permission + scheduling |
| `src/App.jsx` | Added Settings tab to navigation |
| `public/icon.svg` | PWA app icon |
| `vite.config.js` | Updated manifest icons to SVG |

---

## Next Step

**Step 8 — Weekly Email Summaries:** Supabase Edge Function + Resend for sending weekly habit/task reports via email.
