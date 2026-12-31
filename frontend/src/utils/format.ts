import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatTimer(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds))
  const m = Math.floor(safe / 60)
  const s = safe % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

export function formatShortDate(iso: string): string {
  const d = new Date(iso)
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

export function getFirstName(fullName?: string): string {
  if (!fullName) return 'Student'
  return fullName.trim().split(' ')[0] || 'Student'
}

export function getScoreColor(score: number): string {
  if (score >= 85) return '#16A085'
  if (score >= 70) return '#2563EB'
  return '#D97706'
}
