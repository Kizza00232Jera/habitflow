import BottomSheet from '../ui/BottomSheet'

export default function HabitActionSheet({ open, onClose, habit, onEdit, onSkipToday, onArchive, onDelete, showSkip = false }) {
  if (!habit) return null

  const actions = []

  if (showSkip) {
    const today = new Date().toISOString().split('T')[0]
    const isSkipped = (habit.skippedDates || []).includes(today)
    actions.push({
      label: isSkipped ? 'Unskip today' : 'Skip today',
      icon: '⏭️',
      color: 'text-text-secondary',
      handler: () => { onSkipToday?.(habit, isSkipped); onClose() },
    })
  }

  actions.push(
    {
      label: 'Edit habit',
      icon: '✏️',
      color: 'text-accent',
      handler: () => { onEdit?.(habit); onClose() },
    },
    {
      label: 'Archive',
      icon: '📦',
      color: 'text-text-secondary',
      handler: () => { onArchive?.(habit.id); onClose() },
    },
    {
      label: 'Delete',
      icon: '✕',
      color: 'text-accent-pink',
      handler: () => { onDelete?.(habit.id); onClose() },
    },
  )

  return (
    <BottomSheet open={open} onClose={onClose} title={`${habit.emoji} ${habit.name}`}>
      <div className="space-y-1">
        {actions.map(({ label, icon, color, handler }) => (
          <button
            key={label}
            onClick={handler}
            className="w-full flex items-center gap-3 px-3 py-3 rounded-lg text-left hover:bg-bg-elevated active:scale-[0.98] transition-all duration-100"
          >
            <span className={`text-sm ${color}`}>{icon}</span>
            <span className="text-sm font-body text-text-primary">{label}</span>
          </button>
        ))}
      </div>
    </BottomSheet>
  )
}
