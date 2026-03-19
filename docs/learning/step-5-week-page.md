# Step 5 — Week Page

## What We Built

The Week Page is the task planning hub:
- **Week header** with `< Week of Mar 16 >` navigation
- **Overall ProgressRing** — week-level completion percentage
- **Day cards** — horizontal scroll, each with its own progress ring and task list
- **MoveTaskSheet** — bottom sheet to move/copy tasks to another day with smart suggestions
- **Backlog drawer** — tasks with no date, can be restored
- **WeekBarChart** — Recharts bar chart showing completed vs total per day

---

## ProgressRing (SVG)

An animated circular progress indicator using SVG `stroke-dashoffset`:

```jsx
// The math:
const circumference = 2 * Math.PI * radius  // full circle length
const offset = circumference - (percentage / 100) * circumference

// SVG draws a circle, but only shows a portion:
<circle
  strokeDasharray={circumference}   // full length
  strokeDashoffset={offset}          // hide this much
/>
```

The animation trick is the same as ProgressBar — render at 0%, then after 50ms update to the real value. CSS `transition-all duration-600` handles the smooth fill.

The `-rotate-90` on the SVG starts the arc from the top (12 o'clock) instead of the default right (3 o'clock).

---

## Day Cards

Each card is a self-contained mini-view for one day:

```
┌────────────────────┐
│ Tuesday    [ring]  │
│ 09.12.2025         │
│                    │
│ ☐ Review PR        │
│ ☑ Write tests      │
│ ☐ Deploy staging   │
│                    │
│ + Add              │
└────────────────────┘
```

Cards are `w-[260px]` (fixed width) inside a horizontal scroll container with `snap-x snap-mandatory` for snap scrolling on mobile.

Today's card gets an orange border: `border-accent`.

---

## Smart Move Suggestions

When you move a task, the app remembers which day of the week you typically move similar tasks to.

**How it works:**
1. You move "Gym session" to Wednesday
2. The word "session" (>3 chars) gets logged: `{ keyword: "session", movedToDay: 3, count: 1 }`
3. Next time you move "Gym session", count becomes 2
4. Once count ≥ 2, Wednesday shows a "🔮 Suggested" badge in the day picker

```js
// On move, log keywords
const keywords = taskText.toLowerCase().split(/\s+/).filter(w => w.length > 3)
for (const keyword of keywords) {
  // Increment count in movementLog table
}

// When showing day picker, check for suggestions
const suggestedDay = await getSuggestedDay(taskText)
// Returns day-of-week number (0-6) or null
```

---

## Recharts Bar Chart

Recharts uses declarative React components:

```jsx
<BarChart data={data}>
  <Bar dataKey="total" fill="#2A2A2A" />     {/* dark gray = total tasks */}
  <Bar dataKey="completed" fill="#F97316" />  {/* orange = completed */}
</BarChart>
```

The `data` array looks like:
```js
[
  { day: 'Mon', completed: 3, total: 5 },
  { day: 'Tue', completed: 2, total: 4 },
  ...
]
```

We had to install `react-is` as a missing peer dependency for Recharts 3 + React 19.

---

## Backlog

Tasks with `date = ''` live in the backlog. The Backlog drawer:
- Opens from a button in the week header
- Shows all backlog tasks with "Restore" and "Delete" buttons
- "Restore" puts the task back on today's date

---

## Files Created/Modified

| File | Purpose |
|---|---|
| `src/components/ui/ProgressRing.jsx` | Animated SVG circular progress |
| `src/components/tasks/DayCard.jsx` | Single day card with tasks and inline add |
| `src/components/tasks/MoveTaskSheet.jsx` | Move/copy task bottom sheet with smart suggestions |
| `src/components/tasks/Backlog.jsx` | Backlog drawer with restore/delete |
| `src/components/stats/WeekBarChart.jsx` | Recharts bar chart for weekly overview |
| `src/pages/WeekPage.jsx` | Full Week Page |
| `vite.config.js` | Increased chunk size warning limit for Recharts |

---

## Next Step

**Step 6 — Stats Page:** Global progress, habit analysis table with animated bars and streak badges, task stats, and Recharts line + bar charts.
