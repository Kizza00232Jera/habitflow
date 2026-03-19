# Step 8 — Weekly Email Summaries

## What We Built

An optional feature that sends a weekly email summary of your habits and tasks. The email is triggered on Monday morning when you open the app and covers the previous week.

## Architecture Overview

```
Phone (PWA)
┌──────────────────────────────┐
│ 1. buildWeeklySummary()      │
│    (aggregates IndexedDB)    │
│                              │
│ 2. buildEmailHtml()          │
│    (generates dark-themed    │
│     HTML email string)       │
│                              │
│ 3. emailjs.send()            │
│    (sends HTML to EmailJS)   │
└──────────────┬───────────────┘
               │ HTTPS POST
               ▼
         ┌───────────┐
         │  EmailJS   │
         │  (routes   │
         │  to Gmail/ │
         │  Outlook)  │
         └─────┬─────┘
               │
               ▼
          📧 User's inbox
```

No backend needed — everything happens in the browser.

## Key Files

| File | Purpose |
|------|---------|
| `src/utils/emailUtils.js` | Data aggregation, HTML builder, EmailJS send |
| `src/pages/TodayPage.jsx` | Monday morning banner — "Send Weekly Summary?" |
| `src/pages/SettingsPage.jsx` | Email toggle, address input, test send button |
| `.env` | EmailJS service ID, template ID, public key |

## How emailUtils.js Works

### buildWeeklySummary()

Collects all data for the previous week from IndexedDB:

```js
export async function buildWeeklySummary(weekStartsOn = 1) {
  // 1. Calculate "last week" date range (Mon-Sun or Sun-Sat)
  const lastWeekStart = startOfWeek(...)
  const lastWeekEnd = ...

  // 2. Load all data from IndexedDB via Dexie
  const habits = await db.habits.toArray()
  const completions = await db.habitCompletions.toArray()
  const tasks = await db.tasks.toArray()

  // 3. For each habit: count scheduled days vs completed days
  //    Uses isHabitScheduledForDate() to respect repeatDays/customDates

  // 4. For tasks: count completed / moved / incomplete

  // 5. Generate insights:
  //    "what went well" = habits with >= 80% completion
  //    "needs work" = habits with < 50% completion

  return { weekLabel, habits, tasks, insights, overallHabitPercent }
}
```

### buildEmailHtml()

Generates a complete HTML email using template literals with inline CSS. Email clients strip `<style>` tags, so every style must be inline.

Key email HTML rules:
- Use `<table>` for layout (not flexbox/grid — email clients don't support them)
- All styles inline (`style="..."`)
- Web-safe fonts with fallbacks
- No CSS variables
- Test in Gmail, Outlook, and Apple Mail

### sendWeeklySummary()

Ties it all together:

```js
export async function sendWeeklySummary(email) {
  // 1. Aggregate data
  const summary = await buildWeeklySummary(weekStartsOn)

  // 2. Build HTML
  const html = buildEmailHtml(summary)

  // 3. Send via EmailJS
  await emailjs.send(serviceId, templateId, {
    to_email: email,
    subject: `HabitFlow Weekly Summary — ${summary.weekLabel}`,
    html_content: html,
  }, publicKey)

  // 4. Record that we sent this week (prevents duplicates)
  await db.appSettings.update('settings', {
    lastEmailSentWeek: summary.weekStart,
  })
}
```

## Why EmailJS?

We originally planned Supabase Edge Functions + Resend, but:
- Resend's test domain only sends to the account owner's email
- Supabase Edge Functions add backend complexity
- EmailJS sends from the browser — no server needed
- 200 free emails/month (plenty for weekly summaries)
- Sends to any email address, no domain verification

## EmailJS Setup

### 1. Create account
Go to [emailjs.com](https://emailjs.com) and sign up.

### 2. Add an Email Service
- Go to **Email Services** → **Add New Service**
- Choose your email provider (Gmail, Outlook, etc.)
- Connect your account
- Copy the **Service ID** (e.g., `service_abc123`)

### 3. Create an Email Template
- Go to **Email Templates** → **Create New Template**
- Set the **Subject** field to: `{{subject}}`
- Set the **Content** field to: `{{{html_content}}}` (triple braces = raw HTML, not escaped)
- Set **To Email** to: `{{to_email}}`
- Copy the **Template ID** (e.g., `template_xyz789`)

### 4. Get your Public Key
- Go to **Account** → **General**
- Copy your **Public Key**

### 5. Add to .env
```
VITE_EMAILJS_SERVICE_ID=service_abc123
VITE_EMAILJS_TEMPLATE_ID=template_xyz789
VITE_EMAILJS_PUBLIC_KEY=your_public_key_here
```

### 6. Test
- Run `npm run dev`
- Go to Settings → enable email summary → enter your email
- Tap "Send test email"
- Check your inbox

## Monday Banner Logic

```js
async function checkEmailReminder() {
  const s = await db.appSettings.get('settings')
  if (!s?.emailSummaryEnabled || !s?.emailAddress) return
  // Only show on Mondays (getDay() === 1)
  if (getDay(new Date()) !== 1) return
  // Don't show if already sent this week
  if (s.lastEmailSentWeek === getToday()) return
  setShowEmailBanner(true)
}
```

On Monday, a banner appears: "Send your weekly summary email?" with Send/Dismiss. Once sent, `lastEmailSentWeek` is updated so you won't be prompted again that week.

## What the Email Looks Like

Dark-themed HTML email matching the app:
- **Header**: Orange gradient with "Weekly Summary" and date range
- **Overall Score**: Large percentage number (green/yellow/red based on score)
- **Habits table**: Each habit with emoji, name, progress bar, completion count
- **Tasks stats**: Three columns — Completed (green) / Moved (amber) / Incomplete (red)
- **Insights**: "What went well" (green list) and "Room for improvement" (amber list)
- **Footer**: "Sent from HabitFlow"

## Security Note

The EmailJS public key is exposed in client-side code. This is by design — it can only trigger YOUR specific email templates. An attacker could spam your email quota, but they can't send arbitrary emails. For a personal app, this is acceptable.
