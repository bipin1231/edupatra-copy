export type Cartoon = {
  title: string
  slug: string
  thumb: string
}

export type CartoonWithNumber = Cartoon & {
  number: number
}

const CARTOONS: Cartoon[] = [
  {
    title: 'Teachers-in-politics',
    slug: 'teachers-politics',
    thumb: 'https://media.edusanjal.com/__sized__/cartoons/teachers-in-politics-thumbnail-600x441-70.jpg',
  },
  {
    title: 'thesis-in-Rs-12',
    slug: 'thesis-rs-12',
    thumb: 'https://media.edusanjal.com/__sized__/cartoons/educartoon---12-ruppe-thesis-thumbnail-600x441-70.jpg',
  },
  {
    title: 'fake certificate',
    slug: 'fake-certificate',
    thumb: 'https://media.edusanjal.com/__sized__/cartoons/certificate---educartoon-thumbnail-600x441-70.jpg',
  },
  {
    title: 'Education-Library',
    slug: 'education-library',
    thumb: 'https://media.edusanjal.com/__sized__/cartoons/Edu-cartoon_Library-condition-for-web-thumbnail-600x441-70.jpg',
  },
  {
    title: 'SEE Result gpa',
    slug: 'see-result-gpa',
    thumb: 'https://media.edusanjal.com/__sized__/cartoons/see-result-grade-thumbnail-600x441-70.jpg',
  },
  {
    title: 'educartoon_TU Exam',
    slug: 'educartoon_tu-exam',
    thumb: 'https://media.edusanjal.com/__sized__/cartoons/TU-exam-educartoon-thumbnail-600x441-70.jpg',
  },
  {
    title: 'educartoon bpkihs',
    slug: 'educartoon-bpkihs',
    thumb: 'https://media.edusanjal.com/__sized__/cartoons/educartoon-bpkihs-thumbnail-600x441-70.jpg',
  },
  {
    title: 'educartoon-school textbooks',
    slug: 'educartoon-school-textbooks',
    thumb: 'https://media.edusanjal.com/__sized__/cartoons/school-books-thumbnail-600x441-70.jpg',
  },
  {
    title: 'educartoon b and c',
    slug: 'educartoon-b-and-c',
    thumb: 'https://media.edusanjal.com/__sized__/cartoons/Edu-cartoon_Band-C---thumbnail-600x441-70.jpg',
  },
  {
    title: 'educartoon certificate',
    slug: 'educartoon-certificate',
    thumb: 'https://media.edusanjal.com/__sized__/cartoons/edu-cartoon-certificate-thumbnail-600x441-70.jpg',
  },
  {
    title: 'Corona vs SEE and Grade 12',
    slug: 'corona-vs-see-and-grade-12',
    thumb: 'https://media.edusanjal.com/__sized__/cartoons/educartoon---corona-SEE-12-thumbnail-600x441-70.jpg',
  },
  {
    title: 'student school and covid-19',
    slug: 'student-school-and-covid-19',
    thumb: 'https://media.edusanjal.com/__sized__/cartoons/covid-exam-thumbnail-600x441-70.jpg',
  },
  {
    title: 'close schools corona',
    slug: 'close-schools-corona',
    thumb: 'https://media.edusanjal.com/__sized__/cartoons/corona-school-thumbnail-600x441-70.jpg',
  },
  {
    title: 'educartoon pollution',
    slug: 'educartoon-pollution',
    thumb: 'https://media.edusanjal.com/__sized__/cartoons/Edu-cartoon-Pollution-thumbnail-600x441-70.jpg',
  },
  {
    title: 'Research report on sale',
    slug: 'research-report-sale',
    thumb: 'https://media.edusanjal.com/__sized__/cartoons/research-report-thumbnail-600x441-70.jpg',
  },
  {
    title: 'Education Minister',
    slug: 'education-minister',
    thumb: 'https://media.edusanjal.com/__sized__/cartoons/cartoon-eduminister2-thumbnail-600x441-70.jpg',
  },
  {
    title: 'students beating principal',
    slug: 'students-beating-principal',
    thumb: 'https://media.edusanjal.com/__sized__/cartoons/Cartoon_principal_students_P_lmfU3D0-thumbnail-600x441-70.jpg',
  },
  {
    title: 'Virtual class fee',
    slug: 'virtual-class-fee',
    thumb: 'https://media.edusanjal.com/__sized__/cartoons/vitrual-fee-thumbnail-600x441-70.jpg',
  },
  {
    title: 'Online Classes',
    slug: 'online-classes',
    thumb: 'https://media.edusanjal.com/__sized__/cartoons/educartoon-online-education-thumbnail-600x441-70.jpg',
  },
  {
    title: 'edu semester',
    slug: 'edu-semester',
    thumb: 'https://media.edusanjal.com/__sized__/cartoons/edusemester1-thumbnail-600x441-70.jpg',
  },
]

const NEPALI_DIGITS = ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९']

export function toNepaliNumber(value: number): string {
  return String(value).replace(/\d/g, digit => NEPALI_DIGITS[Number(digit)] ?? digit)
}

export function listCartoons(): Cartoon[] {
  return CARTOONS
}

export function getCartoonBySlug(slug: string): CartoonWithNumber | null {
  const index = CARTOONS.findIndex(cartoon => cartoon.slug === slug)
  if (index === -1)
    return null

  return {
    ...CARTOONS[index]!,
    number: index + 1,
  }
}

export function getOtherCartoons(slug: string): Cartoon[] {
  return CARTOONS.filter(cartoon => cartoon.slug !== slug)
}
