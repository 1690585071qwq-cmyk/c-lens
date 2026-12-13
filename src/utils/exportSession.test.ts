import { afterEach, expect, it, vi } from 'vitest'
import { createWorkspace } from '../engine/workspace'
import { createSampleStudentSession } from './storage'
import { downloadSession, serializeSession } from './exportSession'

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

it('exports only the session, including empty answers and free text', () => {
  const { session } = createWorkspace('pilot')
  session.level3.explanationText = 'I counted from "0".\nFour slots.'
  const parsed = JSON.parse(serializeSession(session))
  expect(parsed).toStrictEqual(session)
  expect(Object.keys(parsed).sort()).toEqual(['level1', 'level2', 'level3', 'locale', 'mode', 'schemaVersion', 'startedAt'])
  expect(parsed.schemaVersion).toBe('1.0')
  expect(parsed.locale).toBe('en')
})

it('exports the Chinese locale with the original learner text and canonical values', () => {
  const session = createSampleStudentSession('zh')
  session.level2.explanationText = '我把 -2 存入了 x。'
  const parsed = JSON.parse(serializeSession(session))
  expect(parsed).toStrictEqual(session)
  expect(parsed.locale).toBe('zh')
  expect(parsed.level2).toMatchObject({
    initialAnswer: 'No match, a = 1',
    reasonId: 'compare',
    transferOutcome: 'solved_after_retry',
    explanationText: '我把 -2 存入了 x。',
  })
})

it('downloads the full record as JSON with a portable timestamp', async () => {
  const link = { href: '', download: '', click: vi.fn(), remove: vi.fn() }
  vi.stubGlobal('document', { createElement: () => link, body: { appendChild: vi.fn() } })
  vi.stubGlobal('window', { setTimeout: (fn: () => void) => fn() })
  const create = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:test')
  const revoke = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {})
  const session = createSampleStudentSession()
  expect(downloadSession(session)).toBe(true)
  expect(link.download).toMatch(/^c-lens-session-[0-9TZ-]+\.json$/)
  expect(link.click).toHaveBeenCalledOnce()
  const file = create.mock.calls[0][0] as Blob
  expect(file.type).toBe('application/json')
  expect(JSON.parse(await file.text())).toStrictEqual(session)
  expect(link.remove).toHaveBeenCalledOnce()
  expect(revoke).toHaveBeenCalledWith('blob:test')
})

it('keeps the preview available when downloads are blocked', () => {
  vi.stubGlobal('document', { createElement: () => ({ remove: vi.fn() }) })
  vi.spyOn(URL, 'createObjectURL').mockImplementation(() => { throw new Error('Blocked') })
  const session = createSampleStudentSession()
  expect(downloadSession(session)).toBe(false)
  expect(JSON.parse(serializeSession(session))).toStrictEqual(session)
})
