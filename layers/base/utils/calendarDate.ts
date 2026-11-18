import type { CalendarDate } from '@internationalized/date'
import {
  CalendarDate as CalendarDateClass,
  createCalendar,
  getLocalTimeZone,
  NepaliCalendar,
  toCalendar,
  today,
} from '@internationalized/date'

// Instantiate directly — createCalendar('nepali') is a no-op on unpatched
// @internationalized/date (e.g. autoadmin's 3.12 nested copy) and returns Gregory.
const bsCalendar = new NepaliCalendar()
const adCalendar = createCalendar('gregory')

export const BS_MIN_YEAR = 2000
export const BS_MAX_YEAR = 2090

export function getBsMinValue() {
  return new CalendarDateClass(bsCalendar, BS_MIN_YEAR, 1, 1)
}

export function getBsMaxValue() {
  return new CalendarDateClass(bsCalendar, BS_MAX_YEAR, 12, 30)
}

export function toJsDate(value: Date | string | null | undefined): Date | null {
  if (!value)
    return null
  if (value instanceof Date)
    return Number.isNaN(value.getTime()) ? null : value
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [y, m, d] = value.split('-').map(Number)
    return new Date(y, (m ?? 1) - 1, d ?? 1)
  }
  const d = new Date(value)
  return Number.isNaN(d.getTime()) ? null : d
}

export function jsDateToAdCalendarDate(value: Date): CalendarDate {
  return new CalendarDateClass(adCalendar, value.getFullYear(), value.getMonth() + 1, value.getDate())
}

export function parseAdModelValue(value: Date | string | null | undefined): CalendarDate | null {
  const d = toJsDate(value)
  if (!d)
    return null
  return jsDateToAdCalendarDate(d)
}

export function calendarDateToAdString(date: CalendarDate | null | undefined): string | null {
  if (!date)
    return null
  const ad = toCalendar(date, adCalendar)
  const y = String(ad.year).padStart(4, '0')
  const m = String(ad.month).padStart(2, '0')
  const day = String(ad.day).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function toBsCalendarDate(adDate: CalendarDate): CalendarDate {
  return toCalendar(adDate, bsCalendar)
}

export function toAdCalendarDate(date: CalendarDate): CalendarDate {
  return toCalendar(date, adCalendar)
}

export function getValidatedBsYear(y: number): number {
  if (y < BS_MIN_YEAR)
    return BS_MIN_YEAR
  if (y > BS_MAX_YEAR)
    return BS_MAX_YEAR
  return y
}

export function formatBsParts(y: number, m: number, d: number): string {
  return `${getValidatedBsYear(y)}-${m}-${d}`
}

export function adCalendarDateToBsString(adDate: CalendarDate): string {
  const bs = toCalendar(adDate, bsCalendar)
  return formatBsParts(bs.year, bs.month, bs.day)
}

/** Always return a Nepali calendar date for the BS-only picker. */
export function toBsCalendarValue(adDate: CalendarDate | null): CalendarDate {
  if (adDate)
    return toBsCalendarDate(adDate)
  return toBsCalendarDate(today(getLocalTimeZone()))
}

export const BS_MONTH_NAMES = [
  'Baishakh',
  'Jestha',
  'Asadh',
  'Shrawan',
  'Bhadra',
  'Ashwin',
  'Kartik',
  'Mangsir',
  'Poush',
  'Magh',
  'Falgun',
  'Chaitra',
] as const

export function getBsMonthName(month: number): string {
  return BS_MONTH_NAMES[month - 1] || ''
}

export function formatBsHeading(date: CalendarDate, view: string): string {
  if (view === 'year')
    return String(date.year)
  if (view === 'month')
    return String(date.year)
  return `${getBsMonthName(date.month)} ${date.year}`
}

export function getCurrentBsYear(): number {
  return toBsCalendarDate(today(getLocalTimeZone())).year
}

/** AD `YYYY-MM-DD` range covering a full BS calendar year (Baishakh 1 – Chaitra end). */
export function bsYearToAdDateRange(bsYear: number): { from: string, to: string } {
  const year = getValidatedBsYear(bsYear)
  const startBs = new CalendarDateClass(bsCalendar, year, 1, 1)
  const daysInChaitra = bsCalendar.getDaysInMonth(new CalendarDateClass(bsCalendar, year, 12, 1))
  const endBs = new CalendarDateClass(bsCalendar, year, 12, daysInChaitra)
  return {
    from: calendarDateToAdString(startBs)!,
    to: calendarDateToAdString(endBs)!,
  }
}
