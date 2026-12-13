import type { SessionRecord } from '../types/diagnostic'

export function serializeSession(session: SessionRecord): string {
  return JSON.stringify(session, null, 2)
}

export async function copySessionJson(field: Pick<HTMLTextAreaElement, 'value' | 'select'>): Promise<'copied' | 'selected'> {
  try {
    await navigator.clipboard.writeText(field.value)
    return 'copied'
  } catch {
    field.select()
    return 'selected'
  }
}

// Some browsers silently discard a download. The UI always offers the same JSON for copying.
export function downloadSession(session: SessionRecord): boolean {
  let url: string | undefined
  const link = document.createElement('a')
  try {
    const file = new Blob([serializeSession(session)], { type: 'application/json' })
    url = URL.createObjectURL(file)
    link.href = url
    link.download = `c-lens-session-${new Date().toISOString().replace(/[:.]/g, '-')}.json`
    document.body.appendChild(link)
    link.click()
    return true
  } catch {
    return false
  } finally {
    link.remove()
    const blobUrl = url
    if (blobUrl) window.setTimeout(() => URL.revokeObjectURL(blobUrl), 1000)
  }
}
