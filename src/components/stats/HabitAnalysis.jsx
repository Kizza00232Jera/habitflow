import { useEffect, useState } from 'react'
import ProgressBar from '../ui/ProgressBar'

export default function HabitAnalysis({ habits, completions, month, getHabitMonthStats, getStreaks }) {
  return (
    <div className="space-y-2">
      {habits.map((habit) => {
        const stats = getHabitMonthStats(habit, completions, month)
        const streaks = getStreaks(habit, completions)
        const isEnded = habit.endDate || habit.archivedAt

        return (
          <div
            key={habit.id}
            className={`bg-bg-surface rounded-xl border border-border p-3 ${
              isEnded ? 'opacity-60' : ''
            }`}
          >
            <div className="flex items-center justify-between mb-1.5">
              <div className="flex items-center gap-2">
                <span className="text-sm">{habit.emoji}</span>
                <span className="text-xs font-body font-medium text-text-primary">{habit.name}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-mono text-text-secondary">
                  {stats.completed}/{stats.activeDays}
                </span>
                {streaks.current > 0 && (
                  <span className="text-[10px] font-mono bg-accent/15 text-accent px-1.5 py-0.5 rounded-full">
                    🔥 {streaks.current}
                  </span>
                )}
              </div>
            </div>

            <ProgressBar percentage={stats.percentage} height={4} />

            <div className="flex items-center justify-between mt-1.5">
              <span className="text-[10px] font-mono text-text-tertiary">
                {stats.percentage}%
              </span>
              {isEnded && (
                <span className="text-[9px] font-body text-text-tertiary italic">
                  ended {habit.endDate || habit.archivedAt}
                </span>
              )}
              {streaks.longest > 0 && !isEnded && (
                <span className="text-[9px] font-mono text-text-tertiary">
                  best: {streaks.longest}d
                </span>
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}
