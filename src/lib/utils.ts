import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'
import { isToday, isYesterday, format } from 'date-fns'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * Formats a date compactly:
 * - Today: "14:30"
 * - Yesterday: "Yesterday 14:30"
 * - This year: "25/12 14:30"
 * - Other year: "25/12/24 14:30"
 */
export function formatCompactDate(date: Date): string {
  const time = format(date, 'HH:mm')
  if (isToday(date)) {
    return time
  }
  if (isYesterday(date)) {
    return `Yesterday ${time}`
  }
  const now = new Date()
  if (date.getFullYear() === now.getFullYear()) {
    return `${format(date, 'd/M')} ${time}`
  }
  return `${format(date, 'd/M/yy')} ${time}`
}

/**
 * Converts a UTC date to a local date preserving the UTC day/month/year.
 * Use this when formatting dates that are stored as UTC midnight but represent a calendar date.
 */
export function toLocalDate(date: Date | string): Date {
  const d = new Date(date)
  return new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate())
}

/**
 * Generates a URL-friendly slug from text.
 */
export function generateSlug(text: string, maxLength = 50): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ñ/g, 'n')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, maxLength)
}
