export default function EmptyState({ message = 'Nothing here yet.' }) {
  return (
    <div className="py-8 text-center">
      <p className="text-text-tertiary text-sm font-body italic">{message}</p>
    </div>
  )
}
