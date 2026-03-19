# Step 8 — Weekly Email Summaries

## What We Built

An optional feature that sends a weekly email summary of your habits and tasks. The email arrives on Monday morning (triggered when you open the app) and covers the previous week.

## Architecture Overview

```
Phone (PWA)                     Cloud
┌─────────────┐    POST JSON    ┌────────────────────────┐
│ emailUtils  │ ──────────────> │ Supabase Edge Function │
│ (aggregate  │                 │ (Deno runtime)         │
│  week data) │                 │                        │
└─────────────┘                 │  1. Receive stats      │
                                │  2. Build HTML email   │
                                │  3. Send via Resend    │
                                └────────────────────────┘
                                         │
                                         ▼
                                    ┌──────────┐
                                    │  Resend  │
                                    │  (email  │
                                    │  service)│
                                    └──────────┘
                                         │
                                         ▼
                                    📧 User's inbox
```

## Key Files

| File | Purpose |
|------|---------|
| `src/utils/emailUtils.js` | Aggregates data from IndexedDB into a JSON payload |
| `supabase/functions/send-weekly-summary/index.ts` | Edge Function that builds HTML and sends via Resend |
| `src/pages/TodayPage.jsx` | Monday morning banner — "Send Weekly Summary?" |
| `src/pages/SettingsPage.jsx` | Email toggle, address input, Supabase URL, test send |

## How emailUtils.js Works

### buildWeeklySummary()

This function collects all the data for the previous week:

```js
export async function buildWeeklySummary(weekStartsOn = 1) {
  // 1. Calculate "last week" date range
  const lastWeekEnd = /* Sunday before this Monday */
  const lastWeekStart = /* Monday of that week */

  // 2. Load all data from IndexedDB
  const habits = await db.habits.toArray()
  const completions = await db.habitCompletions.toArray()
  const tasks = await db.tasks.toArray()

  // 3. For each habit, count scheduled days vs completed days
  // Uses isHabitScheduledForDate() to respect repeatDays/customDates

  // 4. For tasks, count completed/moved/incomplete

  // 5. Generate insights: "what went well" (>80%) and "needs work" (<50%)

  return { weekStart, weekEnd, habits, tasks, insights, overallHabitPercent }
}
```

Key concept: **The PWA aggregates data client-side** and sends a JSON payload to the server. The server never touches your database — it only receives pre-processed stats.

### sendWeeklySummary()

Sends the payload to your Supabase Edge Function:

```js
export async function sendWeeklySummary(email, supabaseUrl) {
  const summary = await buildWeeklySummary()

  const response = await fetch(`${supabaseUrl}/functions/v1/send-weekly-summary`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, ...summary }),
  })

  // Update lastEmailSentWeek to prevent duplicate sends
  await db.appSettings.update('settings', {
    lastEmailSentWeek: summary.weekStart,
  })
}
```

## How the Edge Function Works

Supabase Edge Functions run on **Deno** (not Node.js). They're serverless — you deploy once and they scale automatically.

```ts
serve(async (req) => {
  // 1. Parse the JSON body
  const { email, weekLabel, habits, tasks, insights } = await req.json()

  // 2. Build HTML email using template literals
  const html = buildEmailHtml({ weekLabel, habits, tasks, insights })

  // 3. Send via Resend API
  await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${RESEND_API_KEY}` },
    body: JSON.stringify({ from, to: [email], subject, html })
  })
})
```

### Why inline HTML instead of react-email?

Edge Functions run on Deno, which doesn't easily support React rendering. We use **inline HTML with template literals** — the email is built as a string with inline CSS (required for email compatibility). This is actually simpler and more reliable for email rendering across Gmail, Outlook, Apple Mail, etc.

### Email HTML rules

Email clients strip `<style>` tags and ignore most CSS. Rules:
- All styles must be **inline** (`style="..."`)
- Use `<table>` for layout, not flexbox/grid
- No CSS variables, no gradients in Outlook
- Use web-safe fallback fonts
- Test in multiple clients

## CORS Handling

Since the PWA runs on a different domain than Supabase, we need CORS headers:

```ts
if (req.method === 'OPTIONS') {
  return new Response(null, {
    status: 204,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    },
  })
}
```

The browser sends a **preflight OPTIONS request** before the actual POST. The function must respond to both.

## Monday Banner Logic

```js
async function checkEmailReminder() {
  const s = await db.appSettings.get('settings')
  // Only if email is enabled AND address is set
  if (!s?.emailSummaryEnabled || !s?.emailAddress) return
  // Only show on Mondays
  if (getDay(new Date()) !== 1) return
  // Don't show if already sent this week
  if (s.lastEmailSentWeek === getToday()) return
  setShowEmailBanner(true)
}
```

This runs on every page load. On Monday, you see a small banner asking to send the summary. Tapping "Send" triggers the full flow. Dismissing hides it for the session.

## Duplicate Prevention

We store `lastEmailSentWeek` in appSettings (e.g., `"2026-03-16"`). This ISO date string represents the Monday of the week. If you open the app multiple times on Monday, you only get prompted once.

## Setting Up Supabase + Resend

### 1. Create a Supabase project
- Go to supabase.com → New project
- Copy your project URL (e.g., `https://abc123.supabase.co`)

### 2. Create a Resend account
- Go to resend.com → Sign up
- Get your API key
- Verify your sending domain (or use their test domain for dev)

### 3. Set environment variables in Supabase
```bash
supabase secrets set RESEND_API_KEY=re_xxxxx
supabase secrets set FROM_EMAIL="HabitFlow <noreply@yourdomain.com>"
```

### 4. Deploy the Edge Function
```bash
supabase functions deploy send-weekly-summary
```

### 5. Enter the Supabase URL in Settings
In the app's Settings page, paste your project URL under "Supabase Project URL".

## Testing

1. Enable email summary in Settings
2. Enter your email address
3. Enter your Supabase project URL
4. Tap "Send test email"
5. Check your inbox

## What the Email Looks Like

The email has a dark theme matching the app:
- **Header**: Orange gradient with "Weekly Summary" and date range
- **Overall Score**: Large percentage number
- **Habits table**: Each habit with emoji, name, progress bar, completion count
- **Tasks stats**: Three columns — Completed / Moved / Incomplete
- **Insights**: "What went well" (green) and "Room for improvement" (amber)
- **Footer**: "Sent from HabitFlow"
