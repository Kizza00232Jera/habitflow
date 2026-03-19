import BottomSheet from '../ui/BottomSheet'

export default function TaskActionSheet({ open, onClose, task, onToggle, onMove, onCopy, onUnschedule, onDelete }) {
  if (!task) return null

  const actions = [
    {
      label: task.done ? 'Mark undone' : 'Mark done',
      icon: '✓',
      color: 'text-success',
      handler: () => { onToggle?.(task.id); onClose() },
    },
    {
      label: 'Move to another day',
      icon: '→',
      color: 'text-accent',
      handler: () => { onMove?.(task); onClose() },
    },
    {
      label: 'Copy to another day',
      icon: '📋',
      color: 'text-accent-warm',
      handler: () => { onCopy?.(task); onClose() },
    },
    {
      label: 'Unschedule',
      icon: '📥',
      color: 'text-text-secondary',
      handler: () => { onUnschedule?.(task.id); onClose() },
    },
    {
      label: 'Delete',
      icon: '✕',
      color: 'text-accent-pink',
      handler: () => { onDelete?.(task.id); onClose() },
    },
  ]

  return (
    <BottomSheet open={open} onClose={onClose} title={task.text}>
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
