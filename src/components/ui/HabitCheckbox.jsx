import { useState } from 'react'

export default function HabitCheckbox({ checked, onChange, size = 'md' }) {
  const [animating, setAnimating] = useState(false)

  const sizes = {
    sm: 'w-5 h-5',
    md: 'w-7 h-7',
  }

  const iconSizes = {
    sm: 10,
    md: 14,
  }

  function handleClick() {
    setAnimating(true)
    if (navigator.vibrate) navigator.vibrate(10)
    onChange?.(!checked)
    setTimeout(() => setAnimating(false), 200)
  }

  return (
    <button
      onClick={handleClick}
      className={`
        ${sizes[size]} rounded-md flex items-center justify-center
        transition-all duration-150 ease-out
        ${animating ? 'scale-110' : 'scale-100'}
        ${checked
          ? 'bg-accent border-accent'
          : 'bg-transparent border-border-active/30 border'
        }
      `}
      style={{
        transitionProperty: 'transform, background-color, border-color',
      }}
    >
      {checked && (
        <svg
          width={iconSizes[size]}
          height={iconSizes[size]}
          viewBox="0 0 14 14"
          fill="none"
          stroke="white"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <polyline points="2.5 7 5.5 10.5 11.5 3.5" />
        </svg>
      )}
    </button>
  )
}
