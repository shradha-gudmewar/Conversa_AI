import React from 'react'

interface ProgressBarProps {
  label: string
  value: number
  color?: string
}

export const ProgressBar: React.FC<ProgressBarProps> = ({
  label,
  value,
  color = '#2563EB',
}) => {
  const clamped = Math.max(0, Math.min(100, value))
  return (
    <div className="flex items-center gap-4">
      <span className="w-32 text-sm font-medium text-slate-700 shrink-0">{label}</span>
      <div className="flex-1 h-2.5 rounded-full bg-slate-100 overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-700 ease-out"
          style={{ width: `${clamped}%`, backgroundColor: color }}
        />
      </div>
      <span className="w-9 text-right text-sm font-bold text-primary tabular-nums">{Math.round(clamped)}</span>
    </div>
  )
}
