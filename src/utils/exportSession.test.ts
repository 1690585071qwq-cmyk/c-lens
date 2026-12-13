import { afterEach, expect, it, vi } from 'vitest'
import { createWorkspace, reduceWorkspace, type Action } from '../engine/workspace'
import { createSampleStudentSession } from './storage'
import { copySessionJson, downloadSession, serializeSession } from './exportSession'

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
  expect(parsed.schemaVersion).toBe('1.1')
  expect(parsed.locale).toBe('en')
  expect(parsed.level1).toMatchObject({ initialMismatchSnapshot: null, transferHistory: [] })
  expect(parsed.level2).toMatchObject({ labVisitedStates: [], transferHistory: [] })
  expect(parsed.level3).toMatchObject({ labVisitedStates: [], transferHistory: [] })
})

it('exports the first mismatch, paired answers in submission order, and visited lab states', () => {
  const actions: Action[] = [
    { type: 'lock', answer: '3' },
    { type: 'reason', reasonId: 'round', confidence: 'certain', otherReasonText: '' },
    { type: 'revise' },
    { type: 'lock', answer: '2' },
    { type: 'reason', reasonId: 'truncate', confidence: 'certain', otherReasonText: '' },
    { type: 'attempt', answer: '2 | -5' },
    { type: 'attempt', answer: '2 | -4' },
    { type: 'switch', level: 'level3' },
    { type: 'lock', answer: 'Updates the last element (50) to 99' },
    { type: 'reason', reasonId: 'one_based', confidence: 'certain', otherReasonText: '' },
    { type: 'interact', visit: 'arr[2]' },
    { type: 'interact', visit: 'arr[5]' },
    { type: 'interact', visit: 'arr[-1]' },
  ]
  const { session } = actions.reduce(reduceWorkspace, createWorkspace('pilot'))
  const parsed = JSON.parse(serializeSession(session))
  expect(parsed.level1).toMatchObject({
    initialAnswer: '2',
    initialMismatchSnapshot: { answer: '3', reasonId: 'round', confidence: 'certain', expectedValueByRule: '2' },
    transferHistory: ['2 | -5', '2 | -4'],
    transferOutcome: 'solved_after_retry',
  })
  expect(parsed.level3.labVisitedStates).toEqual(['arr[2]', 'arr[5]', 'arr[-1]'])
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
    labVisitedStates: ['equal5', 'assign0'],
    transferHistory: ['else branch, x = 10', 'if branch, x = -2'],
    transferOutcome: 'solved_after_retry',
    explanationText: '我把 -2 存入了 x。',
  })
})

it('copies the exact JSON preview and reports success without selecting the field', async () => {
  const writeText = vi.fn().mockResolvedValue(undefined)
  vi.stubGlobal('navigator', { clipboard: { writeText } })
  const field = { value: serializeSession(createSampleStudentSession('zh')), select: vi.fn() }
  expect(await copySessionJson(field)).toBe('copied')
  expect(writeText).toHaveBeenCalledExactlyOnceWith(field.value)
  expect(field.select).not.toHaveBeenCalled()
})

it('selects the JSON for manual copying if the clipboard rejects the write', async () => {
  const writeText = vi.fn().mockRejectedValue(new Error('Not allowed'))
  vi.stubGlobal('navigator', { clipboard: { writeText } })
  const field = { value: serializeSession(createSampleStudentSession()), select: vi.fn() }
  expect(await copySessionJson(field)).toBe('selected')
  expect(writeText).toHaveBeenCalledExactlyOnceWith(field.value)
  expect(field.select).toHaveBeenCalledOnce()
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
