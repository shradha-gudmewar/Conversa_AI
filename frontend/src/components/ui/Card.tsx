import React from 'react'
import { cn } from '../../utils/format'

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  padding?: 'none' | 'sm' | 'md' | 'lg'
}

export const Card: React.FC<CardProps> = ({
  padding = 'md',
  className,
  children,
  ...props
}) => {
  const pad = {
    none: '',
    sm: 'p-4',
    md: 'p-5 sm:p-6',
    lg: 'p-6 sm:p-8',
  }[padding]

  return (
    <div
      className={cn(
        'rounded-2xl bg-white border border-borderline/80 shadow-card',
        pad,
        className
      )}
      {...props}
    >
      {children}
    </div>
  )
}
