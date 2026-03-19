import { useEffect, useState } from 'react'

export default function ProgressRing({
  percentage = 0,
  size = 64,
  strokeWidth = 5,
  color = 'var(--color-accent)',
}) {
  const [animatedPct, setAnimatedPct] = useState(0)
  const radius = (size - strokeWidth) / 2
  const circumference = 2 * Math.PI * radius
  const offset = circumference - (animatedPct / 100) * circumference

  useEffect(() => {
    const timer = setTimeout(() => setAnimatedPct(percentage), 50)
    return () => clearTimeout(timer)
  }, [percentage])

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        {/* Background track */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--color-border)"
          strokeWidth={strokeWidth}
        />
        {/* Progress arc */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="transition-all duration-600 ease-out"
        />
      </svg>
      {/* Center text */}
      <span
        className="absolute font-mono font-semibold text-text-primary"
        style={{ fontSize: size * 0.22 }}
      >
        {Math.round(percentage)}%
      </span>
    </div>
  )
}
