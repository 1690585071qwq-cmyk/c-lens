import { describe, expect, it } from 'vitest'
import type { Confidence } from '../types/diagnostic'
import { createWorkspace, reduceWorkspace, type Action, type Workspace } from './workspace'

function run(start: Workspace, ...actions: Action[]) {
  return actions.reduce(reduceWorkspace, start)
}

function reason(reasonId: string, confidence: Confidence = 'certain', otherReasonText = ''): Action {
  return { type: 'reason', reasonId, confidence, otherReasonText }
}

describe('diagnostic workspace', () => {
  it('defaults to English and changes only the locale during a session', () => {
    const before = run(createWorkspace('pilot'),
      { type: 'lock', answer: '2' }, reason('round'), { type: 'reveal', answer: '3' },
      { type: 'transfer' }, { type: 'explain', text: '向零截断' }, { type: 'attempt', correct: false },
      { type: 'switch', level: 'level2' }, { type: 'lock', answer: 'No match, a = 1' },
      reason('other', 'certain', 'I compared the numbers.'), { type: 'interact' },
    )
    const switched = run(before, { type: 'locale', locale: 'zh' })
    expect(before.session.locale).toBe('en')
    expect(switched).toEqual({ ...before, session: { ...before.session, locale: 'zh' } })
    expect(switched.reasonOrder).toBe(before.reasonOrder)
    expect(switched.labInteracted).toBe(before.labInteracted)
    expect(switched.session.level1).toBe(before.session.level1)
    expect(switched.session.level2).toBe(before.session.level2)
    expect(run(switched, { type: 'locale', locale: 'zh' })).toBe(switched)
    expect(run(switched, { type: 'locale', locale: 'en' })).toEqual(before)
  })

  it('requires a locked prediction and keeps that value fixed through reasoning', () => {
    const start = createWorkspace('pilot')
    expect(start.session.mode).toBe('pilot')
    expect(start.reasonOrder.at(-1)).toBe('other')
    expect(run(start, { type: 'switch', level: 'level1' }, { type: 'interact' })).toBe(start)
    expect(run(start, reason('round'), { type: 'transfer' })).toBe(start)
    const locked = run(start, { type: 'lock', answer: '2' }, { type: 'lock', answer: '3' })
    expect(locked.stages.level1).toBe('reason')
    expect(locked.session.level1.initialAnswer).toBe('2')
    expect(start.session.level1.initialAnswer).toBeNull()
  })

  it('routes the correct C rule directly to transfer and counts retries', () => {
    const ready = run(createWorkspace('pilot'), { type: 'lock', answer: '2' }, reason('truncate'))
    expect(ready.stages.level1).toBe('transfer')
    expect(ready.session.level1.counterexampleId).toBe('none_go_transfer')
    expect(ready.session.level1.transferOutcome).toBe('not_started')
    const retry = run(ready, { type: 'attempt', correct: false })
    expect(retry.stages.level1).toBe('transfer')
    expect(retry.session.level1).toMatchObject({ transferAttempts: 1, transferOutcome: 'attempted_unsolved' })
    const done = run(retry, { type: 'explain', text: '  Drop the fraction.  ' }, { type: 'attempt', correct: true })
    expect(done.stages.level1).toBe('complete')
    expect(done.session.level1).toMatchObject({
      transferAttempts: 2,
      transferOutcome: 'solved_after_retry',
      explanationText: 'Drop the fraction.',
    })
    expect(run(done, { type: 'attempt', correct: true }, { type: 'explain', text: '' })).toBe(done)
  })

  it('keeps repeated wrong submissions in progress and saves trimmed optional explanations', () => {
    const ready = run(createWorkspace('pilot'),
      { type: 'lock', answer: '2' }, reason('floor'), { type: 'reveal', answer: '-3' }, { type: 'transfer' },
    )
    expect(run(ready, { type: 'explain', text: '  ' })).toBe(ready)
    const unsolved = run(ready,
      { type: 'attempt', correct: false }, { type: 'explain', text: '  I rounded down.  ' },
      { type: 'attempt', correct: false },
    )
    expect(unsolved.session.level1).toMatchObject({
      transferAttempts: 2, transferOutcome: 'attempted_unsolved', explanationText: 'I rounded down.',
    })
    const solved = run(unsolved, { type: 'explain', text: '  ' }, { type: 'attempt', correct: true })
    expect(solved.session.level1).toMatchObject({
      transferAttempts: 3, transferOutcome: 'solved_after_retry', explanationText: '',
    })
  })

  it.each([['3', true], ['2', false]] as const)(
    'records only the first prediction of %s before revealing the example',
    (answer, aligned) => {
      const lab = run(createWorkspace('default'), { type: 'lock', answer: '2' }, reason('round'))
      expect(lab.stages.level1).toBe('lab')
      expect(run(lab, { type: 'interact' }, { type: 'transfer' })).toBe(lab)
      const revealed = run(lab, { type: 'reveal', answer })
      expect(run(revealed, { type: 'reveal', answer: '2' })).toBe(revealed)
      const done = run(revealed, { type: 'transfer' }, { type: 'attempt', correct: true })
      expect(done.session.level1).toMatchObject({
        routeClassification: 'consistent_misconception',
        counterexampleId: 'eight_div_three',
        counterexamplePrediction: answer,
        counterexampleAlignedWithRule: aligned,
        transferAttempts: 1,
        transferOutcome: 'post_lab_first_try',
      })
    },
  )

  it('lets a learner revise or explicitly keep a mismatch without changing the reason order', () => {
    const start = createWorkspace('default')
    const mismatch = run(start, { type: 'lock', answer: '3' }, reason('floor'))
    expect(mismatch.stages.level1).toBe('mismatch')
    expect(mismatch.session.level1.mismatchClarified).toBe(false)
    expect(run(mismatch, { type: 'revise' })).toEqual(start)
    const kept = run(mismatch, { type: 'keep' }, { type: 'reveal', answer: '3.5' })
    expect(kept.stages.level1).toBe('lab')
    expect(kept.session.level1).toMatchObject({
      mismatchClarified: true,
      routeClassification: 'mismatch',
      counterexampleId: 'int_vs_float_pair',
      counterexampleAlignedWithRule: null,
    })
  })

  it('keeps free-text reasoning distinct from confidence and leaves alignment unscored', () => {
    const result = run(createWorkspace('pilot'),
      { type: 'lock', answer: '2' },
      reason('other', 'guessing', 'I used repeated subtraction.'),
      { type: 'reveal', answer: '3' },
    )
    expect(result.session.level1).toMatchObject({
      otherReasonText: 'I used repeated subtraction.',
      confidence: 'guessing',
      routeClassification: 'unclassified_other',
      counterexampleAlignedWithRule: null,
    })
  })

  it('requires a separate interaction in each fixed lab and remembers it across level switches', () => {
    const started = run(createWorkspace('pilot'),
      { type: 'switch', level: 'level2' },
      { type: 'interact' },
      { type: 'lock', answer: 'Match, a = 5' }, reason('store'),
      { type: 'switch', level: 'level3' },
      { type: 'lock', answer: 'Updates the last element (50) to 99' }, reason('one_based'),
    )
    expect(started.stages).toEqual({ level1: 'predict', level2: 'lab', level3: 'lab' })
    expect(run(started, { type: 'transfer' })).toBe(started)
    const interacted = run(started, { type: 'interact' })
    expect(interacted.labInteracted).toEqual({ level2: false, level3: true })
    expect(run(interacted, { type: 'interact' })).toBe(interacted)
    const level2 = run(interacted, { type: 'switch', level: 'level2' })
    expect(run(level2, { type: 'transfer' })).toBe(level2)
    const result = run(level2,
      { type: 'interact' }, { type: 'transfer' }, { type: 'attempt', correct: true },
      { type: 'switch', level: 'level3' },
      { type: 'transfer' }, { type: 'attempt', correct: false },
    )
    expect(result.stages).toEqual({ level1: 'predict', level2: 'complete', level3: 'transfer' })
    expect(result.session.level2.transferOutcome).toBe('post_lab_first_try')
    expect(result.session.level3.transferAttempts).toBe(1)
    expect(result.session.level3.transferOutcome).toBe('attempted_unsolved')
    expect(result.session).not.toHaveProperty('labInteracted')
    expect(result.session.level1).toBe(started.session.level1)
  })
})
