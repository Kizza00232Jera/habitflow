# Step 4 — Month Page

## What We Built

The Month Page is the habit tracking grid — modeled after the Excel-style tracker in the reference screenshots:
- **Month header** with `< March 2026 >` navigation
- **MonthGrid** — horizontally scrollable with sticky habit names on the left
- **HabitRow** — one row per habit with a checkbox for each day
- **Per-day % row** — completion percentages at the bottom
- **Archived section** — collapsible list of archived habits with "Restore" button
- **FAB** — floating action button to add new habits
- **HabitForm** — bottom sheet with name input, color picker, emoji picker

---

## The Scrollable Grid Pattern

The most complex UI pattern in the app. The key challenge: **the habit names must stay visible while the day columns scroll horizontally.**

### How it works

```
┌─────────────┬──────────────────────────────────────┐
│ (sticky)    │ (scrollable →)                       │
│ 🚿 Cold... │ [✓] [ ] [✓] [✓] [ ] [✓] [✓] ...    │
│ 📚 Read... │ [✓] [✓] [✓] [ ] [✓] [✓] [✓] ...    │
│ %           │  67  50  100  50  67  100 ...        │
└─────────────┴──────────────────────────────────────┘
```

**CSS approach:**
```css
/* Parent: horizontal scroll */
.overflow-x-auto

/* Sticky column: stays fixed on the left */
.sticky .left-0 .z-10 .bg-bg-primary
```

The `bg-bg-primary` on the sticky column is crucial — without it, the scrolling cells would show through behind the habit names.

### Day column width

Each day column is exactly `w-9` (36px). This is a deliberate choice:
- Small enough to fit many days on screen
- Large enough for the `sm` checkbox (20px) with comfortable tap targets
- `min-width: 36px` with `scroll-snap-align: start` for snap scrolling

---

## Month Navigation

We store the current month as a `YYYY-MM` string (e.g., `"2026-03"`):

```js
const [month, setMonth] = useState(getCurrentMonth())

// Navigate
setMonth(prevMonth(month))  // "2026-02"
setMonth(nextMonth(month))  // "2026-04"
```

When the month changes, we reload completions from Dexie:

```js
useEffect(() => {
  loadCompletions(month)
}, [month])
```

---

## Today Column Highlighting

Today's column gets a 2px orange left border:

```jsx
<div className={isTodayCol ? 'border-l-2 border-accent' : ''}>
```

This runs on both the header cells and the habit row cells, creating a continuous vertical highlight.

---

## Per-Day Completion Percentage

The bottom row shows how well you did each day:

```js
const dayPercentages = days.map(day => {
  const dateStr = toDateString(day)
  const completed = activeHabits.filter(h => isCompleted(h.id, dateStr)).length
  return Math.round((completed / activeHabits.length) * 100)
})
```

Color-coded: green (≥80%), orange (≥50%), gray (<50%).

---

## Archived Habits

Habits can be archived (not deleted) to preserve their historical data. The archived section:

1. Hidden by default — just shows "Archived (2)" as a toggle
2. Clicking reveals archived habits with muted styling (`opacity-60`)
3. Shows their stats for the selected month: `8/10`
4. "Restore" button sets `archivedAt = null`

---

## FAB Positioning

The floating action button needs to stay inside the phone container on desktop:

```jsx
style={{ right: 'max(1rem, calc((100vw - 430px) / 2 + 1rem))' }}
```

This CSS `max()` ensures:
- On phone: 1rem from the right edge
- On desktop: 1rem from the right edge of the 430px container

---

## HabitForm + EmojiPicker

The form uses our `BottomSheet` component and includes:

**Name input** — standard text input with focus border animation

**Color picker** — 8 color circles, selected one gets a ring:
```jsx
className={color === c ? 'ring-2 ring-offset-2 ring-offset-bg-surface scale-110' : ''}
```

**EmojiPicker** — grouped by category (Fitness, Mind, Health, Lifestyle) with 10 emojis each. Selected emoji gets an orange background highlight.

---

## Files Created/Modified

| File | Purpose |
|---|---|
| `src/components/habits/MonthGrid.jsx` | Scrollable grid with sticky column + % row |
| `src/components/habits/HabitRow.jsx` | Single habit row with day checkboxes |
| `src/components/habits/HabitForm.jsx` | Add/edit habit bottom sheet |
| `src/components/ui/EmojiPicker.jsx` | Categorized emoji selector |
| `src/pages/MonthPage.jsx` | Full month page with navigation, grid, archived, FAB |

---

## Next Step

**Step 5 — Week Page:** Horizontal day cards with progress rings, task management, move/copy flow with smart suggestions, and the backlog drawer.
