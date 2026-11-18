import { CalendarDate, createCalendar } from '@internationalized/date'
import { toBsCalendarDate } from './calendarDate'

const adCalendar = createCalendar('gregory')

const MONTHS = ['बैशाख', 'जेष्ठ', 'आषाढ', 'श्रावण', 'भाद्र', 'आश्विन', 'कार्तिक', 'मंसिर', 'पौष', 'माघ', 'फाल्गुण', 'चैत्र']
const EN_MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const WEEKDAYS = ['आइतबार', 'सोमबार', 'मंगलबार', 'बुधबार', 'बिहीबार', 'शुक्रबार', 'शनिबार']
const EN_WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const CHARS = '०१२३४५६७८९'

const REPLACEMENTS: Record<string, string> = {
  years: 'वर्ष',
  year: 'वर्ष',
  months: 'महिना',
  month: 'महिना',
  weeks: 'हप्ता',
  week: 'हप्ता',
  days: 'दिन',
  day: 'दिन',
  hours: 'घण्टा',
  hour: 'घण्टा',
  minutes: 'मिनेट',
  minute: 'मिनेट',
  seconds: 'सेकेन्ड',
  second: 'सेकेन्ड',
  ago: 'अघि',
}

type DateInput = Date | string | number | [number, number, number]

function tupleFromDate(date: Date): [number, number, number] {
  // Published timestamps are wall-clock Nepal days, not the host TZ (SSR is often UTC).
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Kathmandu',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
  }).formatToParts(date)
  const numberPart = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find(part => part.type === type)?.value)
  return [numberPart('year'), numberPart('month'), numberPart('day')]
}

function tupleFromString(value: string): [number, number, number] {
  // ISO timestamps (e.g. 2024-07-20T12:00:00.000Z) must go through Date
  if (value.includes('T') || value.includes(':') || value.includes('/')) {
    return tupleFromDate(new Date(value))
  }
  const parts = value.split('-').map(Number)
  return [parts[0], parts[1], parts[2]]
}

function normalizeAdDate(date: DateInput): [number, number, number] {
  if (date instanceof Date) {
    return tupleFromDate(date)
  }
  if (typeof date === 'number') {
    return tupleFromDate(new Date(date))
  }
  if (typeof date === 'string') {
    return tupleFromString(date)
  }
  return [date[0], date[1], date[2]]
}

export function ad2bs(date: DateInput): [number, number, number] | undefined {
  const [year, month, day] = normalizeAdDate(date)
  if (!year || month < 1 || month > 12 || day < 1 || day > 31) {
    return undefined
  }
  try {
    const bs = toBsCalendarDate(new CalendarDate(adCalendar, year, month, day))
    // Client must resolve the patched package; unpatched createCalendar('nepali')
    // silently returns Gregory and would print AD month names as BS.
    if (bs.calendar.identifier !== 'nepali') {
      return undefined
    }
    return [bs.year, bs.month, bs.day]
  }
  catch {
    return undefined
  }
}

function toNepaliDigits(value: number) {
  return String(value).replace(/\d/g, digit => CHARS[Number(digit)])
}

function bsTupleToStr(tup: [number, number, number]) {
  const [year, month, day] = tup
  return `${MONTHS[month - 1]} ${toNepaliDigits(day)}, ${toNepaliDigits(year)}`
}

function kathmanduWeekday(date: DateInput) {
  const [year, month, day] = normalizeAdDate(date)
  return new Date(Date.UTC(year, month - 1, day)).getUTCDay()
}

export function adToBsWeekday(date: DateInput) {
  const index = kathmanduWeekday(date)
  return WEEKDAYS[index] ?? ''
}

export function adToEnWeekday(date: DateInput) {
  const index = kathmanduWeekday(date)
  return EN_WEEKDAYS[index] ?? ''
}

export function adToBsStr(date: DateInput) {
  const bsDate = ad2bs(date)
  if (!bsDate) {
    return ''
  }
  return bsTupleToStr(bsDate)
}

export function adToEnStr(date: DateInput) {
  const [year, month, day] = normalizeAdDate(date)
  if (!year || month < 1 || month > 12 || day < 1 || day > 31)
    return ''
  return `${EN_MONTHS[month - 1]} ${day}, ${year}`
}

export function naturalTimeToNepali(value: string, short = true) {
  let result = value
  if (short) {
    const splits = result.split(',')
    if (splits.length) {
      result = splits[0]
    }
  }
  const numReplacements: Record<string, string> = {}
  for (let index = 0; index < CHARS.length; index++) {
    numReplacements[String(index)] = CHARS[index]
  }
  const allReplacements = { ...REPLACEMENTS, ...numReplacements }
  for (const [key, replacement] of Object.entries(allReplacements)) {
    result = result.replace(new RegExp(key, 'g'), replacement)
  }
  result = result.replace(/s/g, '').replace(/an/g, '१')
  if (short && !result.endsWith('अघि')) {
    result = `${result} अघि`
  }
  return result
}

export function formatNaturalTime(date: Date) {
  const now = Date.now()
  const diffSeconds = Math.floor((now - date.getTime()) / 1000)
  if (diffSeconds < 60) {
    return naturalTimeToNepali(`${diffSeconds} seconds ago`)
  }
  const diffMinutes = Math.floor(diffSeconds / 60)
  if (diffMinutes < 60) {
    return naturalTimeToNepali(`${diffMinutes} minute${diffMinutes === 1 ? '' : 's'} ago`)
  }
  const diffHours = Math.floor(diffMinutes / 60)
  if (diffHours < 24) {
    return naturalTimeToNepali(`${diffHours} hour${diffHours === 1 ? '' : 's'} ago`)
  }
  const diffDays = Math.floor(diffHours / 24)
  if (diffDays < 7) {
    return naturalTimeToNepali(`${diffDays} day${diffDays === 1 ? '' : 's'} ago`)
  }
  const diffWeeks = Math.floor(diffDays / 7)
  if (diffWeeks < 5) {
    return naturalTimeToNepali(`${diffWeeks} week${diffWeeks === 1 ? '' : 's'} ago`)
  }
  const diffMonths = Math.floor(diffDays / 30)
  if (diffMonths < 12) {
    return naturalTimeToNepali(`${diffMonths} month${diffMonths === 1 ? '' : 's'} ago`)
  }
  const diffYears = Math.floor(diffDays / 365)
  return naturalTimeToNepali(`${diffYears} year${diffYears === 1 ? '' : 's'} ago`)
}
