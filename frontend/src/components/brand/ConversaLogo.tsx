import React from 'react'
import { cn } from '../../utils/format'

interface ConversaLogoProps {
  variant?: 'light' | 'dark'
  size?: 'sm' | 'md' | 'lg'
  className?: string
}

export const ConversaLogo: React.FC<ConversaLogoProps> = ({
  variant = 'dark',
  size = 'md',
  className,
}) => {
  const iconSize = size === 'sm' ? 'h-8 w-8' : size === 'lg' ? 'h-11 w-11' : 'h-9 w-9'
  const textSize = size === 'sm' ? 'text-base' : size === 'lg' ? 'text-2xl' : 'text-lg'

  return (
    <div className={cn('inline-flex items-center gap-2.5 select-none', className)}>
      <div
        className={cn(
          iconSize,
          'flex items-center justify-center rounded-full bg-secondary shadow-md shrink-0'
        )}
      >
        <svg viewBox="0 0 32 32" fill="none" className="h-5 w-5">
          <rect x="4" y="12" width="3" height="8" rx="1.5" fill="#FFFFFF" />
          <rect x="9.5" y="7" width="3" height="18" rx="1.5" fill="#FFFFFF" />
          <rect x="15" y="4" width="3" height="24" rx="1.5" fill="#FFFFFF" />
          <rect x="20.5" y="9" width="3" height="14" rx="1.5" fill="#FFFFFF" />
          <rect x="26" y="12.5" width="2.5" height="7" rx="1.25" fill="#FFFFFF" opacity="0.85" />
        </svg>
      </div>
      <span
        className={cn(
          textSize,
          'font-extrabold tracking-tight',
          variant === 'light' ? 'text-white' : 'text-primary'
        )}
      >
        Conversa{' '}
        <span className={variant === 'light' ? 'text-blue-400' : 'text-secondary'}>AI</span>
      </span>
    </div>
  )
}
