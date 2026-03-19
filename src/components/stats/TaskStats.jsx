export default function TaskStats({ stats }) {
  if (stats.total === 0) {
    return (
      <p className="text-text-tertiary text-xs font-body italic py-3 text-center">
        No tasks this month.
      </p>
    )
  }

  const rows = [
    { label: 'Completed on time', value: stats.completedOnTime, color: 'text-success' },
    { label: 'Moved', value: stats.moved, color: 'text-accent' },
    { label: 'Unscheduled', value: stats.backlogged, color: 'text-text-secondary' },
    { label: 'Dropped', value: stats.dropped, color: 'text-accent-pink' },
  ]

  return (
    <div className="space-y-2">
      {rows.map(({ label, value, color }) => {
        const pct = Math.round((value / stats.total) * 100)
        return (
          <div key={label} className="flex items-center justify-between">
            <span className="text-xs font-body text-text-secondary">{label}</span>
            <div className="flex items-center gap-2">
              <span className={`text-xs font-mono font-medium ${color}`}>{value}</span>
              <span className="text-[10px] font-mono text-text-tertiary w-8 text-right">{pct}%</span>
            </div>
          </div>
        )
      })}
    </div>
  )
}
