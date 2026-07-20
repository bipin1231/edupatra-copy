import { BS_CALENDAR } from './nepdate-data'

const BS_EQUIV = [2000, 9, 17] as const
const AD_EQUIV = [1944, 1, 1] as const

const MONTHS = ['बैशाख', 'जेष्ठ', 'आषाढ', 'श्रावण', 'भाद्र', 'आश्विन', 'कार्तिक', 'मंसिर', 'पौष', 'माघ', 'फाल्गुण', 'चैत्र']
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
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()]
}

function tupleFromString(value: string): [number, number, number] {
  // ISO timestamps (e.g. 2024-07-20T12:00:00.000Z) must go through Date
  if (value.includes('T') || value.includes(':') || value.includes('/')) {
    return tupleFromDate(new Date(value))
  }
  const parts = value.split('-').map(Number)
  return [parts[0], parts[1], parts[2]]
}

function countAdDays(beginAdDate: readonly [number, number, number], endAdDate: readonly [number, number, number]) {
  const begin = new Date(beginAdDate[0], beginAdDate[1] - 1, beginAdDate[2])
  const end = new Date(endAdDate[0], endAdDate[1] - 1, endAdDate[2])
  return Math.floor((end.getTime() - begin.getTime()) / (1000 * 60 * 60 * 24))
}

function addBsDays(bsDate: [number, number, number], numDays: number): [number, number, number] {
  let [year, month, day] = bsDate
  day += numDays
  while (day > BS_CALENDAR[year][month - 1]) {
    day -= BS_CALENDAR[year][month - 1]
    month += 1
    if (month > 12) {
      month = 1
      year += 1
    }
  }
  return [year, month, day]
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
  const adDate = normalizeAdDate(date)
  const [year, month, day] = adDate
  if (year < 1944 || year > 2033 || month < 1 || month > 12 || day < 1 || day > 31) {
    return undefined
  }
  const dateDelta = countAdDays(AD_EQUIV, adDate)
  return addBsDays([...BS_EQUIV], dateDelta)
}

function bsTupleToStr(tup: [number, number, number]) {
  let [year, month, day] = tup
  let dayStr = String(day)
  for (let index = 0; index < dayStr.length; index++) {
    dayStr = dayStr.replace(dayStr[index], CHARS[Number(dayStr[index])])
  }
  let yearStr = String(year)
  for (let index = 0; index < yearStr.length; index++) {
    yearStr = yearStr.replace(yearStr[index], CHARS[Number(yearStr[index])])
  }
  const monthStr = MONTHS[month - 1]
  return `${monthStr} ${dayStr}, ${yearStr}`
}

export function adToBsStr(date: DateInput) {
  const bsDate = ad2bs(date)
  if (!bsDate) {
    return ''
  }
  return bsTupleToStr(bsDate)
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
