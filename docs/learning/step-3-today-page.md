# Step 3 — Today Page

## What We Built

The default view users see when they open HabitFlow:
- **Greeting header** — time-aware ("Good morning, Antonio") + today's date
- **Progress bar** — 3px orange bar at the top showing combined habit + task completion
- **Habits section** — each habit as a row with emoji, name, and animated checkbox
- **Tasks section** — swipeable task items with inline add
- **Empty states** — friendly messages when no data exists
- **BottomSheet** — reusable slide-up panel component

---

## Component Breakdown

### HabitCheckbox

A custom checkbox with a scale animation and haptic feedback.

```jsx
// Scale animation: 1.0 → 1.1 → 1.0 over 200ms
const [animating, setAnimating] = useState(false)

function handleClick() {
  setAnimating(true)
  if (navigator.vibrate) navigator.vibrate(10) // haptic feedback on mobile
  onChange?.(!checked)
  setTimeout(() => setAnimating(false), 200)
}
```

**Key decisions:**
- Two sizes: `sm` (20px, for month grid) and `md` (28px, for today page)
- Empty state: transparent with a subtle border
- Checked state: solid orange fill with a white checkmark SVG
- `navigator.vibrate(10)` gives a tiny haptic buzz on Android

### TaskItem (Swipe Gestures)

Touch-based swipe detection using three events:

```
onTouchStart → record starting X position
onTouchMove  → calculate offset, move element with transform
onTouchEnd   → decide action based on final offset
```

**Thresholds:**
- Swipe right > 80px → complete the task
- Swipe left > 80px → reveal action strip (done, move, copy, backlog, delete)

```jsx
// The visual movement uses CSS transform for smooth animation
style={{ transform: `translateX(${offset}px)` }}
```

**Why not a library?** For simple swipe-to-reveal, native touch events are lighter than installing a gesture library. We clamp the offset to prevent over-scrolling.

### BottomSheet

A reusable slide-up panel with:
- **Backdrop**: semi-transparent black with `backdrop-blur-sm`
- **Drag handle**: users can drag down to dismiss
- **Dismiss threshold**: if dragged past 30% of sheet height, it closes

```jsx
// Drag detection
function handleDragEnd() {
  if (dragOffset > sheetHeight * 0.3) {
    onClose() // dismiss
  } else {
    snapBack() // return to original position
  }
}
```

### ProgressBar

Animated progress bar that fills from 0 to the target percentage on mount:

```jsx
useEffect(() => {
  // Delay to trigger CSS transition from 0 → target
  const timer = setTimeout(() => setWidth(percentage), 50)
  return () => clearTimeout(timer)
}, [percentage])
```

The trick: render at 0% width first, then after 50ms update to the real width. The CSS `transition-all duration-600` handles the smooth animation.

---

## State Management Pattern

The Today Page combines data from two stores:

```
useHabitStore → habits list + completions (which habits are done today)
useTaskStore  → today's tasks
useSettingsStore → user name for greeting
```

### Loading Pattern

```jsx
useEffect(() => {
  loadCompletions(getCurrentMonth()) // load this month's completions
  loadTasks()                         // load today's tasks
}, [])
```

We load completions for the whole month (not just today) because the habit store needs them for other views too.

### Task Loading

Tasks use a local `useState` instead of reading directly from the Zustand store. This is because we filter tasks by today's date and need to refresh after mutations:

```jsx
async function loadTasks() {
  const allTasks = await useTaskStore.getState().loadAllTasks()
  setTasks(allTasks.filter(t => t.date === today))
}
```

---

## Progress Calculation

Combined progress across habits AND tasks:

```js
const habitsDone = activeHabits.filter(h => isCompleted(h.id, today)).length
const tasksDone = tasks.filter(t => t.done).length
const totalItems = activeHabits.length + tasks.length
const completedItems = habitsDone + tasksDone
const progressPct = totalItems > 0
  ? Math.round((completedItems / totalItems) * 100)
  : 0
```

This feeds the thin progress bar at the top — giving users instant visual feedback on their day.

---

## Design Decisions

| Decision | Why |
|---|---|
| 3px progress bar at very top | Subtle but always visible, doesn't take space |
| Emoji left, checkbox right | Natural reading order, thumb reaches checkbox easily |
| Inline add task (not modal) | Lower friction — tap, type, enter |
| "Clean slate. Add something." | Friendly, not intimidating empty state |
| `active:scale-[0.98]` on habit rows | Micro-interaction — feels tactile |

---

## Files Created/Modified

| File | Purpose |
|---|---|
| `src/components/ui/HabitCheckbox.jsx` | Animated checkbox with haptic feedback |
| `src/components/ui/TaskItem.jsx` | Swipeable task with action strip |
| `src/components/ui/BottomSheet.jsx` | Reusable slide-up panel |
| `src/components/ui/ProgressBar.jsx` | Animated horizontal progress bar |
| `src/components/ui/EmptyState.jsx` | "Nothing here" placeholder |
| `src/pages/TodayPage.jsx` | Full Today Page with all sections |

---

## Next Step

**Step 4 — Month Page:** The habit tracking grid with horizontal scroll, sticky habit names, and day-by-day checkboxes.
