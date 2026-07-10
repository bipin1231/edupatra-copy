export function extractFirstImageUrlFromContent(content: unknown): string | undefined {
  if (!content) return undefined

  // Most common: HTML string (rich text editors)
  if (typeof content === 'string') {
    // <img ... src="...">
    const imgTagMatch = content.match(/<img[^>]+src=["']([^"']+)["'][^>]*>/i)
    if (imgTagMatch?.[1]) return imgTagMatch[1]

    // Markdown: ![alt](url)
    const mdMatch = content.match(/!\[[^\]]*]\(([^)\s]+)(?:\s+["'][^"']*["'])?\)/)
    if (mdMatch?.[1]) return mdMatch[1]

    return undefined
  }

  // Fallback: JSON-like content (walk for { src: "..." })
  if (typeof content === 'object') {
    try {
      const seen = new Set<unknown>()
      const stack: unknown[] = [content]
      while (stack.length) {
        const node = stack.pop()
        if (!node || typeof node !== 'object') continue
        if (seen.has(node)) continue
        seen.add(node)
        const obj = node as Record<string, unknown>
        if ('src' in obj) {
          const src = obj.src
          if (typeof src === 'string' && src.length) return src
        }
        for (const value of Object.values(obj)) {
          if (value && typeof value === 'object') stack.push(value)
        }
      }
    }
    catch {
      // ignore
    }
  }

  return undefined
}

// Helper to extract image URL from various formats
export function extractImageUrl(value: unknown): string | undefined {
  if (!value) return undefined
  if (typeof value === 'string' && value.length) return value
  if (typeof value === 'object') {
    const obj = value as Record<string, unknown>
    const candidates = [obj.url, obj.src, obj.path, obj.value]
    for (const c of candidates) {
      if (typeof c === 'string' && c.length) return c
    }
  }
  return undefined
}
