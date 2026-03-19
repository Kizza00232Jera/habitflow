import { useEffect, useState } from 'react'

export default function ProgressBar({ percentage, height = 3, className = '' }) {
  const [width, setWidth] = useState(0)

  useEffect(() => {
    // Animate on mount
    const timer = setTimeout(() => setWidth(percentage), 50)
    return () => clearTimeout(timer)
  }, [percentage])

  return (
    <div
      className={`w-full bg-border rounded-full overflow-hidden ${className}`}
      style={{ height }}
    >
      <div
        className="h-full bg-accent rounded-full transition-all duration-600 ease-out"
        style={{ width: `${width}%` }}
      />
    </div>
  )
}
