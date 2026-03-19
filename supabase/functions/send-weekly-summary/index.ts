// Supabase Edge Function: send-weekly-summary
// Receives week stats from the PWA, renders HTML email, sends via Resend.
//
// Environment variables required (set in Supabase dashboard):
//   RESEND_API_KEY — your Resend API key
//   FROM_EMAIL     — verified sender address (e.g. "HabitFlow <noreply@yourdomain.com>")

import { serve } from 'https://deno.land/std@0.177.0/http/server.ts'

const RESEND_API_URL = 'https://api.resend.com/emails'

serve(async (req) => {
  // CORS preflight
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

  if (req.method !== 'POST') {
    return new Response('Method not allowed', { status: 405 })
  }

  try {
    const body = await req.json()
    const { email, weekLabel, habits, tasks, insights, overallHabitPercent } = body

    if (!email) {
      return new Response('Missing email address', { status: 400 })
    }

    const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY')
    const FROM_EMAIL = Deno.env.get('FROM_EMAIL') || 'HabitFlow <noreply@habitflow.app>'

    if (!RESEND_API_KEY) {
      return new Response('RESEND_API_KEY not configured', { status: 500 })
    }

    // Build the HTML email
    const html = buildEmailHtml({ weekLabel, habits, tasks, insights, overallHabitPercent })

    // Send via Resend
    const res = await fetch(RESEND_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${RESEND_API_KEY}`,
      },
      body: JSON.stringify({
        from: FROM_EMAIL,
        to: [email],
        subject: `HabitFlow Weekly Summary — ${weekLabel}`,
        html,
      }),
    })

    if (!res.ok) {
      const error = await res.text()
      console.error('Resend error:', error)
      return new Response(`Email send failed: ${error}`, {
        status: 502,
        headers: { 'Access-Control-Allow-Origin': '*' },
      })
    }

    return new Response(JSON.stringify({ success: true }), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
      },
    })
  } catch (err) {
    console.error('Edge function error:', err)
    return new Response(`Internal error: ${err.message}`, {
      status: 500,
      headers: { 'Access-Control-Allow-Origin': '*' },
    })
  }
})

// ----- HTML Email Builder -----

function buildEmailHtml({ weekLabel, habits, tasks, insights, overallHabitPercent }) {
  const habitRows = (habits || [])
    .map((h) => {
      const barWidth = Math.max(h.percentage, 4)
      const barColor = h.percentage >= 80 ? '#22c55e' : h.percentage >= 50 ? '#F59E0B' : '#ef4444'
      return `
        <tr>
          <td style="padding: 8px 12px; color: #E5E5E5; font-size: 14px;">
            ${h.emoji} ${h.name}
          </td>
          <td style="padding: 8px 12px; width: 120px;">
            <div style="background: #2A2A2A; border-radius: 4px; height: 8px; width: 100%;">
              <div style="background: ${barColor}; border-radius: 4px; height: 8px; width: ${barWidth}%;"></div>
            </div>
          </td>
          <td style="padding: 8px 12px; color: #A3A3A3; font-size: 13px; text-align: right; white-space: nowrap;">
            ${h.completed}/${h.total} (${h.percentage}%)
          </td>
        </tr>`
    })
    .join('')

  const wellDoneList = (insights?.wellDone || [])
    .map((w) => `<li style="color: #22c55e; margin-bottom: 4px;">${w}</li>`)
    .join('')

  const needsWorkList = (insights?.needsWork || [])
    .map((w) => `<li style="color: #F59E0B; margin-bottom: 4px;">${w}</li>`)
    .join('')

  const overallColor =
    overallHabitPercent >= 80 ? '#22c55e' : overallHabitPercent >= 50 ? '#F59E0B' : '#ef4444'

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>HabitFlow Weekly Summary</title>
</head>
<body style="margin: 0; padding: 0; background-color: #0A0A0A; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #0A0A0A; padding: 20px 0;">
    <tr>
      <td align="center">
        <table width="100%" style="max-width: 480px; background-color: #141414; border-radius: 16px; overflow: hidden;">

          <!-- Header -->
          <tr>
            <td style="background: linear-gradient(135deg, #F59E0B, #D97706); padding: 28px 24px; text-align: center;">
              <h1 style="margin: 0; color: #0A0A0A; font-size: 22px; font-weight: 700;">
                Weekly Summary
              </h1>
              <p style="margin: 6px 0 0; color: #0A0A0A; font-size: 13px; opacity: 0.8;">
                ${weekLabel}
              </p>
            </td>
          </tr>

          <!-- Overall Score -->
          <tr>
            <td style="padding: 24px 24px 16px; text-align: center;">
              <p style="margin: 0 0 6px; color: #A3A3A3; font-size: 11px; text-transform: uppercase; letter-spacing: 2px;">
                Overall Habit Score
              </p>
              <p style="margin: 0; color: ${overallColor}; font-size: 42px; font-weight: 700;">
                ${overallHabitPercent}%
              </p>
            </td>
          </tr>

          <!-- Habits Table -->
          <tr>
            <td style="padding: 0 24px 16px;">
              <p style="margin: 0 0 10px; color: #A3A3A3; font-size: 11px; text-transform: uppercase; letter-spacing: 2px;">
                Habits
              </p>
              <table width="100%" cellpadding="0" cellspacing="0" style="background: #1A1A1A; border-radius: 10px; overflow: hidden;">
                ${habitRows || '<tr><td style="padding: 16px; color: #A3A3A3; text-align: center;">No habits tracked</td></tr>'}
              </table>
            </td>
          </tr>

          <!-- Tasks Stats -->
          <tr>
            <td style="padding: 0 24px 16px;">
              <p style="margin: 0 0 10px; color: #A3A3A3; font-size: 11px; text-transform: uppercase; letter-spacing: 2px;">
                Tasks
              </p>
              <table width="100%" cellpadding="0" cellspacing="0" style="background: #1A1A1A; border-radius: 10px; overflow: hidden;">
                <tr>
                  <td style="padding: 14px; text-align: center; border-right: 1px solid #2A2A2A;">
                    <p style="margin: 0; color: #22c55e; font-size: 24px; font-weight: 700;">${tasks?.completedOnTime || 0}</p>
                    <p style="margin: 4px 0 0; color: #A3A3A3; font-size: 10px; text-transform: uppercase;">Completed</p>
                  </td>
                  <td style="padding: 14px; text-align: center; border-right: 1px solid #2A2A2A;">
                    <p style="margin: 0; color: #F59E0B; font-size: 24px; font-weight: 700;">${tasks?.moved || 0}</p>
                    <p style="margin: 4px 0 0; color: #A3A3A3; font-size: 10px; text-transform: uppercase;">Moved</p>
                  </td>
                  <td style="padding: 14px; text-align: center;">
                    <p style="margin: 0; color: #ef4444; font-size: 24px; font-weight: 700;">${tasks?.incomplete || 0}</p>
                    <p style="margin: 4px 0 0; color: #A3A3A3; font-size: 10px; text-transform: uppercase;">Incomplete</p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Insights -->
          ${
            wellDoneList || needsWorkList
              ? `
          <tr>
            <td style="padding: 0 24px 16px;">
              <table width="100%" cellpadding="0" cellspacing="0" style="background: #1A1A1A; border-radius: 10px; overflow: hidden;">
                ${
                  wellDoneList
                    ? `
                <tr>
                  <td style="padding: 14px 14px ${needsWorkList ? '8px' : '14px'};">
                    <p style="margin: 0 0 6px; color: #22c55e; font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: 1px;">What went well</p>
                    <ul style="margin: 0; padding-left: 18px; font-size: 13px;">${wellDoneList}</ul>
                  </td>
                </tr>`
                    : ''
                }
                ${
                  needsWorkList
                    ? `
                <tr>
                  <td style="padding: ${wellDoneList ? '8px' : '14px'} 14px 14px;">
                    <p style="margin: 0 0 6px; color: #F59E0B; font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: 1px;">Room for improvement</p>
                    <ul style="margin: 0; padding-left: 18px; font-size: 13px;">${needsWorkList}</ul>
                  </td>
                </tr>`
                    : ''
                }
              </table>
            </td>
          </tr>`
              : ''
          }

          <!-- Footer -->
          <tr>
            <td style="padding: 16px 24px 24px; text-align: center;">
              <p style="margin: 0; color: #525252; font-size: 11px;">
                Sent from HabitFlow
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`
}
