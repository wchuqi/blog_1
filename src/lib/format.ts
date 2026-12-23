import { siteConfig } from '../config'

function parseDate(value: string | Date): Date | null {
  if (value instanceof Date) return value
  const text = value.trim()
  if (!text) return null
  // 纯日期按本地日期构造，避免 UTC 与东八区换算后显示成前一天
  const dateOnly = text.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/)
  const date =
    dateOnly !== null
      ? new Date(Number(dateOnly[1]), Number(dateOnly[2]) - 1, Number(dateOnly[3]))
      : new Date(text.replace(' ', 'T'))
  return Number.isNaN(date.getTime()) ? null : date
}

/** 如 2026年12月23日 */
export function formatDate(value: string | Date): string {
  const date = parseDate(value)
  if (!date) return String(value)
  return date.toLocaleDateString(siteConfig.lang, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
}

/** 如 2026-12-23 */
export function formatIsoDate(value: string | Date): string {
  const date = parseDate(value)
  if (!date) return String(value)
  const mm = String(date.getMonth() + 1).padStart(2, '0')
  const dd = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${mm}-${dd}`
}

/** 如 12-23 */
export function formatShortDate(value: string | Date): string {
  const date = parseDate(value)
  if (!date) return String(value)
  const mm = String(date.getMonth() + 1).padStart(2, '0')
  const dd = String(date.getDate()).padStart(2, '0')
  return `${mm}-${dd}`
}

export function yearOf(value: string): string {
  const date = parseDate(value)
  return date ? String(date.getFullYear()) : '未分类'
}
