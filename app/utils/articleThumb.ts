import { articleThumbArt } from './articleThumbArt'

const BLUE = '#2c6494'

function esc(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function wrap(title: string, max = 40) {
  const words = title.split(/\s+/).filter(Boolean)
  const lines: string[] = []
  let line = ''
  for (const word of words) {
    const next = line ? `${line} ${word}` : word
    if (line && next.length > max) {
      lines.push(line)
      line = word
    }
    else {
      line = next
    }
  }
  if (line)
    lines.push(line)
  return lines.slice(0, 3)
}

export function articleThumbSvg(title: string) {
  const lines = wrap(title.trim() || 'Edupatra')
  const lineH = 48
  const firstY = 290 - ((lines.length - 1) * lineH) / 2
  const text = lines.map((line, i) =>
    `<tspan x="360" dy="${i === 0 ? 0 : lineH}">${esc(line)}</tspan>`,
  ).join('')
  const titleText = `<text y="${firstY}" fill="${BLUE}" font-size="34" font-family="Noto Sans Devanagari, Mukta, sans-serif">${text}</text>`
  return articleThumbArt.replace('</svg>', `${titleText}</svg>`)
}

export function articleThumb(title: string) {
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(articleThumbSvg(title))}`
}
