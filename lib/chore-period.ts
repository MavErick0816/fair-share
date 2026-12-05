export type ChoreFrequency = 'daily' | 'weekly'

export function chorePeriodKey(frequency: string, now = new Date()): string {
  const day = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()))

  if (frequency === 'daily') return `daily-${day.toISOString().slice(0, 10)}`

  // ISO weeks start on Monday. Move to Thursday to determine the ISO week year.
  const weekday = day.getUTCDay() || 7
  day.setUTCDate(day.getUTCDate() + 4 - weekday)
  const weekYear = day.getUTCFullYear()
  const yearStart = new Date(Date.UTC(weekYear, 0, 1))
  const weekNumber = Math.ceil(((day.getTime() - yearStart.getTime()) / 86_400_000 + 1) / 7)
  return `weekly-${weekYear}-W${String(weekNumber).padStart(2, '0')}`
}
