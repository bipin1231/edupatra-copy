// Generate excerpt from content (first 145 chars, end on word boundary, strip formatting, add ellipsis)
export function generateExcerptFromContent(content: unknown): string | undefined {
  if (!content) return undefined

  let text = ''

  // Extract text from various content formats
  if (typeof content === 'string') {
    text = content
  }
  else if (typeof content === 'object') {
    // Try to extract text from JSON-like structures
    try {
      const jsonStr = JSON.stringify(content)
      // Basic extraction - look for text in "text", "content", or "value" fields
      const obj = content as Record<string, unknown>
      if (typeof obj.text === 'string') {
        text = obj.text
      }
      else if (typeof obj.content === 'string') {
        text = obj.content
      }
      else if (typeof obj.value === 'string') {
        text = obj.value
      }
      else {
        text = jsonStr
      }
    }
    catch {
      return undefined
    }
  }
  else {
    return undefined
  }

  if (!text) return undefined

  // Strip HTML tags
  text = text.replace(/<[^>]*>/g, '')

  // Strip markdown formatting
  // Headers: # ## ### etc.
  text = text.replace(/^#{1,6}\s+/gm, '')
  // Bold/Italic: **text** __text__ *text* _text_
  text = text.replace(/\*\*([^*]+)\*\*/g, '$1')
  text = text.replace(/__([^_]+)__/g, '$1')
  text = text.replace(/\*([^*]+)\*/g, '$1')
  text = text.replace(/_([^_]+)_/g, '$1')
  // Links: [text](url)
  text = text.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
  // Images: ![alt](url)
  text = text.replace(/!\[([^\]]*)\]\([^)]+\)/g, '')
  // Code blocks: ```code```
  text = text.replace(/```[\s\S]*?```/g, '')
  // Inline code: `code`
  text = text.replace(/`([^`]+)`/g, '$1')
  // Lists: - * +
  text = text.replace(/^[\s]*[-*+]\s+/gm, '')
  // Numbered lists: 1. 2. etc.
  text = text.replace(/^\s*\d+\.\s+/gm, '')
  // Blockquotes: >
  text = text.replace(/^>\s+/gm, '')
  // Horizontal rules: --- *** ___
  text = text.replace(/^[-*_]{3,}$/gm, '')

  // Decode HTML entities (basic common ones)
  text = text
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, '\'')
    .replace(/&nbsp;/g, ' ')

  // Clean up whitespace (multiple spaces, newlines, tabs)
  text = text.replace(/\s+/g, ' ').trim()

  if (!text) return undefined

  // Get first 145 characters, ending on word boundary
  const maxLength = 145
  if (text.length <= maxLength) {
    return text
  }

  let excerpt = text.substring(0, maxLength)
  // Find last space before maxLength to end on word boundary
  const lastSpace = excerpt.lastIndexOf(' ')
  if (lastSpace > 0) {
    excerpt = excerpt.substring(0, lastSpace)
  }
  else {
    // If no space found, just truncate at maxLength
    excerpt = text.substring(0, maxLength)
  }

  // Add ellipsis
  return `${excerpt}…`
}
