import ProgressBar from '../ui/ProgressBar'

export default function GlobalProgress({ percentage, habitCount, completionCount }) {
  return (
    <div className="bg-bg-surface rounded-xl border border-border p-4">
      <div className="flex items-center justify-between mb-2">
        <span className="text-sm font-body font-medium text-text-primary">Overall</span>
        <span className="text-lg font-mono font-bold text-accent">{percentage}%</span>
      </div>
      <ProgressBar percentage={percentage} height={6} />
      <p className="text-[11px] font-mono text-text-tertiary mt-2">
        {habitCount} habit{habitCount !== 1 ? 's' : ''} · {completionCount} completion{completionCount !== 1 ? 's' : ''}
      </p>
    </div>
  )
}
