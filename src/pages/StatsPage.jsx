import { useEffect, useState, useMemo } from 'react'
import { useHabitStore } from '../store/habitStore'
import {
  getCurrentMonth,
  getDaysInMonth,
  toMonthDisplay,
  toDateString,
  nextMonth,
  prevMonth,
} from '../utils/dateUtils'
import { getHabitMonthStats, getStreaks, getTaskStats } from '../utils/statsUtils'
import { db } from '../db/habitflowDB'
import { format } from 'date-fns'
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Cell } from 'recharts'
import GlobalProgress from '../components/stats/GlobalProgress'
import HabitAnalysis from '../components/stats/HabitAnalysis'
import TaskStats from '../components/stats/TaskStats'
import { useSettingsStore } from '../store/settingsStore'

const ACCENT_COLORS = { orange: '#F97316', pink: '#ECCBC9' }

export default function StatsPage() {
  const [month, setMonth] = useState(getCurrentMonth())
  const [monthTasks, setMonthTasks] = useState([])

  const accentColor = useSettingsStore((s) => s.settings.accentColor || 'orange')
  const fillColor = ACCENT_COLORS[accentColor] || ACCENT_COLORS.orange

  const habits = useHabitStore((s) => s.habits)
  const completions = useHabitStore((s) => s.completions)
  const loadCompletions = useHabitStore((s) => s.loadCompletions)

  const days = useMemo(() => getDaysInMonth(month), [month])

  useEffect(() => {
    loadCompletions(month)
    loadMonthTasks()
  }, [month])

  async function loadMonthTasks() {
    const startDate = `${month}-01`
    const endDate = `${month}-31`
    const tasks = await db.tasks
      .where('date')
      .between(startDate, endDate, true, true)
      .toArray()
    setMonthTasks(tasks)
  }

  // Overall stats
  const overallStats = useMemo(() => {
    const allHabits = habits.filter((h) => !h.archivedAt || h.archivedAt >= `${month}-01`)
    if (allHabits.length === 0) return { percentage: 0, habitCount: 0, completionCount: 0 }

    const stats = allHabits.map((h) => getHabitMonthStats(h, completions, month))
    const totalCompleted = stats.reduce((sum, s) => sum + s.completed, 0)
    const totalDays = stats.reduce((sum, s) => sum + s.activeDays, 0)

    return {
      percentage: totalDays > 0 ? Math.round((totalCompleted / totalDays) * 100) : 0,
      habitCount: allHabits.length,
      completionCount: totalCompleted,
    }
  }, [habits, completions, month])

  // Task stats
  const taskStats = useMemo(() => getTaskStats(monthTasks), [monthTasks])

  // Daily task data for bar chart
  const dailyTaskData = useMemo(() => {
    const today = new Date()
    return days
      .filter((day) => day <= today)
      .map((day) => {
        const dateStr = toDateString(day)
        const dayTasks = monthTasks.filter((t) => t.date === dateStr)
        return {
          day: format(day, 'd'),
          total: dayTasks.length,
          completed: dayTasks.filter((t) => t.done).length,
        }
      })
  }, [days, monthTasks])

  // All habits that were active during this month (including ended/archived)
  const monthHabits = useMemo(() => {
    return habits.filter((h) => {
      if (h.createdAt > `${month}-31`) return false
      if (h.archivedAt && h.archivedAt < `${month}-01`) return false
      if (h.endDate && h.endDate < `${month}-01`) return false
      return true
    })
  }, [habits, month])

  return (
    <div className="flex-1">
      <div className="p-5">
        {/* Month navigation */}
        <div className="flex items-center justify-between mb-4">
          <button
            onClick={() => setMonth(prevMonth(month))}
            className="text-text-tertiary p-2 active:scale-95 transition-transform duration-100"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <polyline points="15 18 9 12 15 6" />
            </svg>
          </button>
          <h1 className="font-display text-xl font-bold text-text-primary">
            {toMonthDisplay(month)}
          </h1>
          <button
            onClick={() => setMonth(nextMonth(month))}
            className="text-text-tertiary p-2 active:scale-95 transition-transform duration-100"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <polyline points="9 6 15 12 9 18" />
            </svg>
          </button>
        </div>

        {/* Global Progress */}
        <GlobalProgress
          percentage={overallStats.percentage}
          habitCount={overallStats.habitCount}
          completionCount={overallStats.completionCount}
        />

        {/* Habit Analysis */}
        <section className="mt-6">
          <h2 className="text-[11px] font-body font-semibold tracking-widest uppercase text-text-tertiary mb-3">
            Habits
          </h2>
          {monthHabits.length > 0 ? (
            <HabitAnalysis
              habits={monthHabits}
              completions={completions}
              month={month}
              getHabitMonthStats={getHabitMonthStats}
              getStreaks={getStreaks}
            />
          ) : (
            <p className="text-text-tertiary text-xs font-body italic py-3 text-center">
              No habits this month.
            </p>
          )}
        </section>

        {/* Task Stats */}
        <section className="mt-6">
          <h2 className="text-[11px] font-body font-semibold tracking-widest uppercase text-text-tertiary mb-3">
            Tasks
          </h2>
          <div className="bg-bg-surface rounded-xl border border-border p-4">
            <TaskStats stats={taskStats} />
          </div>
        </section>

        {/* Daily Tasks Bar Chart */}
        {dailyTaskData.length > 0 && (
          <section className="mt-6 pb-4">
            <h2 className="text-[11px] font-body font-semibold tracking-widest uppercase text-text-tertiary mb-3">
              Tasks Overview
            </h2>
            <div className="bg-bg-surface rounded-xl border border-border p-4">
              {/* Legend */}
              <div className="flex items-center gap-4 mb-3">
                <div className="flex items-center gap-1.5">
                  <div className="w-2.5 h-2.5 rounded-sm bg-[#2A2A2A]" />
                  <span className="text-[10px] font-body text-text-tertiary">Total tasks</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <div className="w-2.5 h-2.5 rounded-sm bg-accent" />
                  <span className="text-[10px] font-body text-text-tertiary">Completed</span>
                </div>
              </div>
              <div className="h-[140px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={dailyTaskData} barGap={1} barSize={8}>
                    <XAxis
                      dataKey="day"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fontSize: 9, fill: '#9CA3AF', fontFamily: 'DM Mono' }}
                      interval="preserveStartEnd"
                    />
                    <YAxis hide />
                    <Bar dataKey="total" radius={[3, 3, 0, 0]}>
                      {dailyTaskData.map((_, i) => (
                        <Cell key={`t-${i}`} fill="#2A2A2A" />
                      ))}
                    </Bar>
                    <Bar dataKey="completed" radius={[3, 3, 0, 0]}>
                      {dailyTaskData.map((_, i) => (
                        <Cell key={`c-${i}`} fill={fillColor} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </section>
        )}
      </div>
    </div>
  )
}
