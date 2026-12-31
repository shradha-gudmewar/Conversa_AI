import React from 'react'

interface RadialScoreGaugeProps {
  score: number
  label: string
  size?: number
}

export const RadialScoreGauge: React.FC<RadialScoreGaugeProps> = ({
  score,
  label,
  size = 186,
}) => {
  const clamped = Math.max(0, Math.min(100, score))
  const strokeWidth = 14
  const radius = (size - strokeWidth) / 2
  const circumference = 2 * Math.PI * radius
  const dashOffset = circumference * (1 - clamped / 100)

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <defs>
          <linearGradient id="conversaGaugeGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#16A085" />
            <stop offset="100%" stopColor="#2563EB" />
          </linearGradient>
        </defs>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#E2E8F0"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="url(#conversaGaugeGrad)"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          className="transition-all duration-700 ease-out"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <div className="flex items-baseline gap-0.5">
          <span className="text-4xl font-extrabold text-primary">{Math.round(clamped)}</span>
          <span className="text-lg font-semibold text-slate-400">/100</span>
        </div>
        <span className="mt-1 text-sm font-bold text-accent">{label}</span>
      </div>
    </div>
  )
}
