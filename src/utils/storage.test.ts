import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import p1 from '../../pilot-data/p1-pilot-zh.json'
import p2 from '../../pilot-data/p2-pilot-zh.json'
import { createWorkspace, reduceWorkspace, type Action, type Workspace } from '../engine/workspace'
import { clearWorkspace, createSampleStudentSession, loadWorkspace, saveWorkspace } from './storage'

beforeEach(() => {
  const store = new Map<string, string>()
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: vi.fn((key: string, value: string) => store.set(key, value)),
    removeItem: (key: string) => store.delete(key),
  })
})

afterEach(() => {
  vi.unstubAllGlobals()
})

function legacySession(session: Workspace['session']) {
  return {
    ...session,
    schemaVersion: '1.0',
    level1: { ...session.level1, transferHistory: undefined, initialMismatchSnapshot: undefined },
    level2: { ...session.level2, transferHistory: undefined, labVisitedStates: undefined },
    level3: { ...session.level3, transferHistory: undefined, labVisitedStates: undefined },
  }
}

describe('workspace storage', () => {
  it('uses the saved locale unless explicitly overridden and never writes while loading', () => {
    expect(loadWorkspace('pilot').session.locale).toBe('en')
    const chinese = reduceWorkspace(loadWorkspace('pilot', 'zh'), { type: 'lock', answer: '2' })
    expect(chinese.session.locale).toBe('zh')
    saveWorkspace(chinese)
    expect(loadWorkspace('pilot')).toEqual(chinese)
    expect(loadWorkspace('pilot', 'en')).toEqual({ ...chinese, session: { ...chinese.session, locale: 'en' } })
    expect(loadWorkspace('pilot')).toEqual(chinese)
    expect(loadWorkspace('default').session.locale).toBe('en')
    expect(localStorage.setItem).toHaveBeenCalledTimes(1)
  })

  it('keeps progress and defaults to English for sessions saved before language selection', () => {
    const state = reduceWorkspace(createWorkspace('pilot'), { type: 'lock', answer: '3' })
    const legacy = {
      ...state, session: { ...legacySession(state.session), locale: undefined },
      labInteracted: { level2: false, level3: false },
    }
    localStorage.setItem('c-lens:workspace:v1:pilot', JSON.stringify(legacy))
    expect(loadWorkspace('pilot')).toEqual(state)
    expect(loadWorkspace('pilot', 'zh')).toEqual({ ...state, session: { ...state.session, locale: 'zh' } })
    expect(localStorage.setItem).toHaveBeenCalledTimes(1)
  })

  it.each(['fr', null, 5])('rejects invalid saved locale %s', locale => {
    const state = reduceWorkspace(createWorkspace('pilot'), { type: 'lock', answer: '3' })
    const invalid = { ...state, session: { ...state.session, locale } }
    localStorage.setItem('c-lens:workspace:v1:pilot', JSON.stringify(invalid))
    const fresh = loadWorkspace('pilot')
    expect(fresh.session.locale).toBe('en')
    expect(fresh.stages.level1).toBe('predict')
  })

  it('keeps the pilot session separate from the judge session', () => {
    const judge = reduceWorkspace(createWorkspace('default'), { type: 'switch', level: 'level2' })
    const pilot = reduceWorkspace(createWorkspace('pilot'), { type: 'lock', answer: '3' })
    expect(saveWorkspace(judge)).toBe(true)
    expect(saveWorkspace(pilot)).toBe(true)
    expect(loadWorkspace('default')).toEqual(judge)
    expect(loadWorkspace('pilot')).toEqual(pilot)
  })

  it('loads an empty session without writing and clears just the current mode', () => {
    const pilot = reduceWorkspace(loadWorkspace('pilot'), { type: 'lock', answer: '3' })
    const judge = reduceWorkspace(loadWorkspace('default'), { type: 'lock', answer: '2' })
    expect(localStorage.setItem).not.toHaveBeenCalled()
    saveWorkspace(pilot)
    saveWorkspace(judge)
    expect(clearWorkspace('pilot')).toBe(true)
    expect(localStorage.getItem('c-lens:workspace:v1:pilot')).toBeNull()
    expect(loadWorkspace('pilot').stages.level1).toBe('predict')
    expect(loadWorkspace('default')).toEqual(judge)
    expect(localStorage.setItem).toHaveBeenCalledTimes(2)
  })

  it('persists both assignment visits and an unfinished transfer without exporting the old gate', () => {
    const actions: Action[] = [
      { type: 'switch', level: 'level2' },
      { type: 'lock', answer: 'No match, a = 1' },
      { type: 'reason', reasonId: 'compare', confidence: 'certain', otherReasonText: '' },
      { type: 'interact', visit: 'equal5' },
    ]
    const lab = actions.reduce(reduceWorkspace, createWorkspace('pilot'))
    saveWorkspace(lab)
    const resumed = loadWorkspace('pilot')
    expect(reduceWorkspace(resumed, { type: 'transfer' })).toBe(resumed)
    const visited = reduceWorkspace(resumed, { type: 'interact', visit: 'assign0' })
    const transfer = reduceWorkspace(visited, { type: 'transfer' })
    const draft = reduceWorkspace(transfer, { type: 'explain', text: '  I compared the operands.  ' })
    const unsolved = reduceWorkspace(draft, { type: 'attempt', answer: 'else branch, x = 10' })
    saveWorkspace(unsolved)
    const saved = loadWorkspace('pilot')
    expect(saved).not.toHaveProperty('labInteracted')
    expect(saved.session).not.toHaveProperty('labInteracted')
    expect(saved.session.level2).toMatchObject({
      transferAttempts: 1, transferOutcome: 'attempted_unsolved', explanationText: 'I compared the operands.',
      labVisitedStates: ['equal5', 'assign0'], transferHistory: ['else branch, x = 10'],
    })
  })

  it.each([
    ['Undefined Behavior — out-of-bounds write with no C guarantee', 'Undefined behavior (no guaranteed outcome)'],
    ['Updates 50 to 99', 'Updates the last element (50) to 99'],
    ['Expands array to 6 elements', 'Grows the array to hold 6 elements'],
    ['Throws a safe runtime exception', 'Stops safely with a runtime bounds error'],
  ])('migrates v1 answer "%s" and old unfinished outcomes in memory', (before, after) => {
    const { reasonOrder } = createWorkspace('default')
    const session = createSampleStudentSession()
    session.level1.transferOutcome = 'not_started'
    session.level2.transferOutcome = 'not_started'
    session.level2.explanationText = '  Compare  '
    session.level3.initialAnswer = before
    session.level3.transferAttempts = 0
    session.level3.transferOutcome = 'not_started'
    session.level3.explanationText = ''
    const legacy = {
      session: { ...legacySession(session), locale: undefined }, active: 'level3', reasonOrder,
      stages: { level1: 'transfer', level2: 'transfer', level3: 'lab' },
    }
    localStorage.setItem('c-lens:workspace:v1:default', JSON.stringify(legacy))
    const saved = loadWorkspace('default')
    expect(saved.session).toMatchObject({ locale: 'en', schemaVersion: '1.1' })
    expect(saved.session.level1.transferOutcome).toBe('attempted_unsolved')
    expect(saved.session.level2).toMatchObject({ transferOutcome: 'attempted_unsolved', explanationText: 'Compare' })
    expect(saved.session.level3.initialAnswer).toBe(after)
    expect(saved.reasonOrder).toEqual(reasonOrder)
    expect(saved.session.level2.labVisitedStates).toEqual([])
    expect(saved.session.level3.labVisitedStates).toEqual([])
    expect(reduceWorkspace(saved, { type: 'transfer' })).toBe(saved)
    expect(localStorage.setItem).toHaveBeenCalledTimes(1)
  })

  it.each([p1, p2])('preserves the completed 1.0 pilot from $startedAt without inventing history', session => {
    const { reasonOrder } = createWorkspace('pilot')
    const old = {
      session, active: 'level3', reasonOrder,
      stages: { level1: 'complete', level2: 'complete', level3: 'complete' },
      labInteracted: { level2: true, level3: true },
    }
    localStorage.setItem('c-lens:workspace:v1:pilot', JSON.stringify(old))
    const saved = loadWorkspace('pilot')
    expect(saved).toEqual({
      active: old.active, reasonOrder, stages: old.stages,
      session: {
        ...session,
        schemaVersion: '1.1',
        level1: { ...session.level1, initialMismatchSnapshot: null, transferHistory: [] },
        level2: { ...session.level2, labVisitedStates: [], transferHistory: [] },
        level3: { ...session.level3, labVisitedStates: [], transferHistory: [] },
      },
    })
    expect(localStorage.setItem).toHaveBeenCalledTimes(1)
    saveWorkspace(saved)
    expect(loadWorkspace('pilot')).toEqual(saved)
  })

  it('requires fresh visits for an unfinished 1.0 lab while preserving attempts already underway', () => {
    const { reasonOrder } = createWorkspace('default')
    const session = legacySession(createSampleStudentSession())
    session.level2.transferOutcome = 'not_started'
    session.level2.transferAttempts = 0
    session.level2.explanationText = ''
    session.level3.transferOutcome = 'attempted_unsolved'
    const legacy = {
      active: 'level2', session, reasonOrder,
      stages: { level1: 'complete', level2: 'lab', level3: 'transfer' },
      labInteracted: { level2: true, level3: true },
    }
    localStorage.setItem('c-lens:workspace:v1:default', JSON.stringify(legacy))
    const saved = loadWorkspace('default')
    expect(saved.stages).toEqual(legacy.stages)
    expect(reduceWorkspace(saved, { type: 'transfer' })).toBe(saved)
    const attempts = reduceWorkspace(saved, { type: 'switch', level: 'level3' })
    const answer = createSampleStudentSession().level3.transferHistory[0]
    const done = reduceWorkspace(attempts, { type: 'attempt', answer })
    expect(done.session.level3).toMatchObject({
      transferOutcome: 'solved_after_retry', transferAttempts: 2, transferHistory: [answer], labVisitedStates: [],
    })
    saveWorkspace(done)
    expect(loadWorkspace('default')).toEqual(done)
  })

  it.each([null, {}, { level2: true, level3: false }, { level2: false, level3: 'false' }])(
    'rejects inconsistent 1.0 interaction flags %j', labInteracted => {
      const state = createWorkspace('default')
      const old = { ...state, session: legacySession(state.session), active: 'level3', labInteracted }
      localStorage.setItem('c-lens:workspace:v1:default', JSON.stringify(old))
      expect(loadWorkspace('default').active).toBe('level1')
    },
  )

  it('restores progress at every step, including a kept mismatch and a retry', () => {
    let state = createWorkspace('pilot')
    const actions: Action[] = [
      { type: 'lock', answer: '3' },
      { type: 'reason', reasonId: 'round', otherReasonText: '', confidence: 'certain' },
      { type: 'keep' },
      { type: 'reveal', answer: '3.5' },
      { type: 'transfer' },
      { type: 'attempt', answer: '3 | -4' },
      { type: 'explain', text: 'I dropped the fractional part.' },
      { type: 'attempt', answer: '2 | -4' },
    ]
    for (const action of actions) {
      state = reduceWorkspace(state, action)
      expect(saveWorkspace(state)).toBe(true)
      expect(loadWorkspace('pilot')).toEqual(state)
    }
    expect(state.session.level1.transferHistory).toEqual(['3 | -4', '2 | -4'])
  })

  it('retains the original mismatch after revision and a later reload', () => {
    const actions: Action[] = [
      { type: 'lock', answer: '3' },
      { type: 'reason', reasonId: 'floor', confidence: 'certain', otherReasonText: '' },
      { type: 'revise' },
    ]
    const revised = actions.reduce(reduceWorkspace, createWorkspace('default'))
    saveWorkspace(revised)
    const saved = loadWorkspace('default')
    expect(saved.stages.level1).toBe('predict')
    expect(saved.session.level1.initialMismatchSnapshot).toEqual({
      answer: '3', reasonId: 'floor', confidence: 'certain', expectedValueByRule: '2',
    })
  })

  it('restores a direct transfer without a counterexample prediction', () => {
    const locked = reduceWorkspace(createWorkspace('default'), { type: 'lock', answer: '2' })
    const state = reduceWorkspace(locked, {
      type: 'reason', reasonId: 'truncate', otherReasonText: '', confidence: 'certain',
    })
    saveWorkspace(state)
    expect(loadWorkspace('default')).toEqual(state)
  })

  it('trims a saved draft without mutating the source record', () => {
    const state = createWorkspace('default')
    state.session = createSampleStudentSession()
    state.stages = { level1: 'complete', level2: 'complete', level3: 'complete' }
    state.session.level3.explanationText = '  Four elements.  '
    saveWorkspace(state)
    expect(state.session.level3.explanationText).toBe('  Four elements.  ')
    expect(loadWorkspace('default').session.level3.explanationText).toBe('Four elements.')
  })

  it.each(['{', 'null', '{}', '{"session":{"schemaVersion":"0.9"}}'])('rejects unreadable or outdated data %s', raw => {
    vi.stubGlobal('localStorage', { getItem: () => raw })
    expect(loadWorkspace('pilot').session).toMatchObject({ mode: 'pilot', schemaVersion: '1.1' })
  })

  it('rejects corrupted navigation, mismatched routes, and invalid attempt counts', () => {
    const state = createWorkspace('default')
    const corruptions: ((draft: Workspace) => void)[] = [
      draft => { draft.stages.level2 = 'mismatch' },
      draft => { draft.reasonOrder[0] = 'other' },
      draft => { draft.session.level1.counterexampleId = 'ceil_pair' },
      draft => { draft.session.level3.transferAttempts = -1 },
      draft => { draft.session.level1.transferOutcome = 'attempted_unsolved' },
      draft => { draft.session.level2.labVisitedStates = ['equal5'] },
      draft => { draft.session.level1.transferHistory = ['2 | -4'] },
      draft => {
        draft.session.level1.initialMismatchSnapshot = {
          answer: '3', reasonId: 'round', confidence: 'certain', expectedValueByRule: '2.33',
        }
      },
    ]
    for (const corrupt of corruptions) {
      const draft = structuredClone(state)
      draft.active = 'level3'
      corrupt(draft)
      saveWorkspace(draft)
      expect(loadWorkspace('default').active).toBe('level1')
    }
  })

  it('rejects invalid trace entries, contradictory results and unfinished lab gates in completed records', () => {
    const corruptions: ((draft: Workspace) => void)[] = [
      draft => { draft.session.level1.transferHistory = ['-3'] },
      draft => { draft.session.level1.transferHistory = ['3 | -4'] },
      draft => { draft.session.level2.transferHistory[0] = 'if branch, x = -2' },
      draft => { draft.session.level2.labVisitedStates = ['equal5'] },
      draft => { draft.session.level3.labVisitedStates = ['arr[1]'] },
      draft => { draft.session.level3.labVisitedStates = ['arr[7]', 'arr[5]'] },
    ]
    for (const corrupt of corruptions) {
      const draft = createWorkspace('default')
      draft.session = createSampleStudentSession()
      draft.stages = { level1: 'complete', level2: 'complete', level3: 'complete' }
      corrupt(draft)
      saveWorkspace(draft)
      expect(loadWorkspace('default').stages.level1).toBe('predict')
    }
  })

  it('continues in memory when the storage getter is blocked', () => {
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      get() { throw new Error('Access denied') },
    })
    const state = loadWorkspace('pilot')
    expect(state.session.mode).toBe('pilot')
    expect(saveWorkspace(state)).toBe(false)
    expect(clearWorkspace('pilot')).toBe(false)
  })

  it('reports a quota error without losing the current state', () => {
    const state = createWorkspace('default')
    vi.stubGlobal('localStorage', { setItem() { throw new Error('Quota exceeded') } })
    expect(saveWorkspace(state)).toBe(false)
    expect(state.session.mode).toBe('default')
  })
})

it('builds the aligned sample independently of the saved learner', () => {
  const learner = createWorkspace('default')
  saveWorkspace(learner)
  const sample = createSampleStudentSession()
  expect(sample.locale).toBe('en')
  expect(sample.level1).toMatchObject({
    initialAnswer: '2',
    reasonId: 'round',
    counterexamplePrediction: '3',
    counterexampleAlignedWithRule: true,
    initialMismatchSnapshot: null,
    transferHistory: ['2 | -4'],
    transferOutcome: 'post_lab_first_try',
    explanationText: expect.stringContaining('toward zero'),
  })
  expect(sample.level2.transferOutcome).toBe('solved_after_retry')
  expect(sample.level3.transferOutcome).toBe('post_lab_first_try')
  expect(loadWorkspace('default')).toEqual(learner)
  const complete: Workspace = {
    ...learner, session: sample, stages: { level1: 'complete', level2: 'complete', level3: 'complete' },
  }
  saveWorkspace(complete)
  expect(loadWorkspace('default')).toEqual(complete)
})

it('localizes only the fictional explanations while keeping canonical answers and rule IDs', () => {
  const english = createSampleStudentSession()
  const chinese = createSampleStudentSession('zh')
  expect(chinese.locale).toBe('zh')
  for (const id of ['level1', 'level2', 'level3'] as const) {
    expect(chinese[id]).toEqual({ ...english[id], explanationText: expect.stringMatching(/\p{Script=Han}/u) })
  }
})
