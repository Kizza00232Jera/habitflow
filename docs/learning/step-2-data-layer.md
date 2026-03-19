# Step 2 — Data Layer (Dexie.js + Zustand)

## What We Built

In this step we created the entire data foundation for HabitFlow:
- **Database schema** — Dexie.js wrapping IndexedDB
- **3 Zustand stores** — habits, tasks, settings
- **Utility functions** — date helpers and stats calculations
- **Seed data** — example habits, completions, and tasks for development

---

## Why IndexedDB (via Dexie.js) Instead of localStorage?

| Feature | localStorage | IndexedDB (Dexie) |
|---|---|---|
| Storage limit | ~5-10MB | 100MB+ |
| Data structure | Key-value strings only | Structured objects with indexes |
| Querying | Manual JSON.parse everything | Real queries (where, filter, sort) |
| Persistence | Browser can evict anytime | Can be marked persistent |
| Performance | Blocking (synchronous) | Non-blocking (async) |

### The Persistence Trick: `navigator.storage.persist()`

By default, browsers treat all storage as "best-effort" — they can delete it when space is low. Calling `navigator.storage.persist()` asks the browser to keep your data permanently. On mobile PWAs, this is almost always granted.

```js
// We call this once on app mount (usePersistence.js)
const granted = await navigator.storage.persist()
// granted = true means your data is safe
```

---

## How Dexie.js Works

Dexie is a wrapper around IndexedDB that gives you a clean, Promise-based API.

### Defining a Schema

```js
import Dexie from 'dexie'

export const db = new Dexie('HabitFlowDB')

db.version(1).stores({
  habits: '++id, order, archivedAt, createdAt',
  //       ^      ^      ^            ^
  //       |      |      |            └── indexed for queries
  //       |      |      └── indexed to filter active vs archived
  //       |      └── indexed for sorting
  //       └── auto-incrementing primary key
})
```

**Key concept:** You only declare *indexes* in the schema, not all fields. You can store any fields you want — indexes just make certain queries fast.

### Compound Indexes

```js
habitCompletions: '++id, habitId, date, [habitId+date]'
//                                       ^^^^^^^^^^^^^^^^^^
// This compound index lets us look up "is habit 3 done on 2026-03-19?"
// in O(1) time instead of scanning the whole table
```

### CRUD Operations

```js
// Create
const id = await db.habits.add({ name: 'Gym', emoji: '💪', ... })

// Read
const habit = await db.habits.get(id)
const all = await db.habits.toArray()

// Update
await db.habits.update(id, { name: 'Gym Session' })

// Delete
await db.habits.delete(id)

// Query with index
const completions = await db.habitCompletions
  .where('[habitId+date]')
  .equals([habitId, '2026-03-19'])
  .first()
```

### Schema Versioning (Migrations)

When you need to change the schema later:

```js
db.version(1).stores({ habits: '++id, order' })
db.version(2).stores({ habits: '++id, order, category' })
// Dexie handles the migration automatically
```

---

## How Zustand Works

Zustand is a tiny state manager for React. A store is just a function.

### Creating a Store

```js
import { create } from 'zustand'

export const useHabitStore = create((set, get) => ({
  // State
  habits: [],

  // Actions
  loadHabits: async () => {
    const habits = await db.habits.orderBy('order').toArray()
    set({ habits })  // Updates state, triggers re-renders
  },

  addHabit: async ({ name, emoji, color }) => {
    await db.habits.add({ name, emoji, color, ... })
    await get().loadHabits()  // Reload after mutation
  },
}))
```

### Using in Components

```jsx
function HabitList() {
  const habits = useHabitStore(state => state.habits)
  const toggleCompletion = useHabitStore(state => state.toggleCompletion)

  return habits.map(h => (
    <div key={h.id} onClick={() => toggleCompletion(h.id, today)}>
      {h.emoji} {h.name}
    </div>
  ))
}
```

### Why Not Redux?

| | Zustand | Redux Toolkit |
|---|---|---|
| Boilerplate | ~10 lines | ~40 lines |
| Bundle size | ~1KB | ~11KB |
| Learning curve | Minimal | Moderate |
| Providers needed | No | Yes (`<Provider>`) |

---

## The Zustand + Dexie Pattern

The pattern we use throughout the app:

1. **Dexie is the source of truth** — all data lives in IndexedDB
2. **Zustand holds an in-memory copy** — for fast React rendering
3. **Every mutation writes to Dexie first**, then reloads into Zustand

```
User Action → Zustand Action → Write to Dexie → Reload from Dexie → Update Zustand → React Re-renders
```

This means:
- Data survives page refreshes (it's in IndexedDB)
- React renders are fast (reading from memory, not disk)
- You never have stale data (always reload after writes)

---

## Date Utilities (date-fns)

We use `date-fns` for all date operations. Unlike Moment.js or dayjs, it's tree-shakeable — you only import what you use.

```js
import { format, parseISO, differenceInDays } from 'date-fns'

// Parse a date string
const date = parseISO('2026-03-19')

// Format for display
format(date, 'MMMM yyyy')  // "March 2026"
format(date, 'EEE')        // "Thu"

// Calculate differences
differenceInDays(new Date(), parseISO('2026-03-01'))  // 18
```

### Our Convention

All dates stored in the database use `YYYY-MM-DD` strings (not Date objects). This keeps IndexedDB queries simple and avoids timezone issues.

---

## Stats Calculation — Habit Lifecycle

The trickiest part is calculating stats for habits that were added mid-month or archived:

```
March 2026
|---created Mar 5---|---archived Mar 20---|

Active window: Mar 5 → Mar 20 = 16 days
If completed 12 times: 12/16 = 75%
```

The function `getHabitMonthStats()` handles all edge cases:
- Created this month → starts counting from creation date
- Archived this month → stops counting at archive date
- Spans full month → counts all days
- Future dates → stops at today (don't count tomorrow as a "miss")

---

## Streak Calculation

A streak counts consecutive days of completions:

```
✅ ✅ ✅ ❌ ✅ ✅ ← current streak: 2, longest: 3
```

The streak is "active" only if the last completion was today or yesterday. Otherwise the current streak resets to 0.

---

## Files Created

| File | Purpose |
|---|---|
| `src/db/habitflowDB.js` | Dexie schema — 5 tables with indexes |
| `src/db/seed.js` | Example data for development |
| `src/store/habitStore.js` | Habits + completions CRUD |
| `src/store/taskStore.js` | Tasks with move/copy/backlog + smart suggestions |
| `src/store/settingsStore.js` | Singleton app settings |
| `src/utils/dateUtils.js` | Date formatting and navigation helpers |
| `src/utils/statsUtils.js` | Habit stats, streaks, day progress, task stats |

---

## Try It Yourself

1. Open DevTools → Application → IndexedDB → HabitFlowDB
2. You should see all 5 tables with seed data
3. Refresh the page — data persists
4. Try in the console:
   ```js
   // These won't work directly in console but show the pattern
   import { db } from './src/db/habitflowDB'
   await db.habits.toArray()  // See all habits
   ```

---

## Next Step

**Step 3 — Today Page:** We'll build the first real UI using this data layer. Habit checkboxes with animations, swipeable tasks, and the greeting header.
