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
  it('requires a locked prediction and keeps that value fixed through reasoning', () => {
    const start = createWorkspace('pilot')
    expect(start.session.mode).toBe('pilot')
    expect(start.reasonOrder.at(-1)).toBe('other')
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
    const retry = run(ready, { type: 'attempt', correct: false })
    expect(retry.stages.level1).toBe('transfer')
    const done = run(retry, { type: 'explain', text: 'Drop the fraction.' }, { type: 'attempt', correct: true })
    expect(done.stages.level1).toBe('complete')
    expect(done.session.level1).toMatchObject({
      transferAttempts: 2,
      transferOutcome: 'solved_after_retry',
      explanationText: 'Drop the fraction.',
    })
    expect(run(done, { type: 'attempt', correct: true }, { type: 'explain', text: '' })).toBe(done)
  })

  it.each([['3', true], ['2', false]] as const)(
    'records only the first prediction of %s before revealing the example',
    (answer, aligned) => {
      const lab = run(createWorkspace('default'), { type: 'lock', answer: '2' }, reason('round'))
      expect(lab.stages.level1).toBe('lab')
      expect(run(lab, { type: 'transfer' })).toBe(lab)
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

  it('preserves each level independently and always shows the two fixed labs', () => {
    const started = run(createWorkspace('pilot'),
      { type: 'switch', level: 'level2' },
      { type: 'lock', answer: 'Match, a = 5' }, reason('store'),
      { type: 'switch', level: 'level3' },
      { type: 'lock', answer: 'Updates 50 to 99' }, reason('one_based'),
    )
    expect(started.stages).toEqual({ level1: 'predict', level2: 'lab', level3: 'lab' })
    const result = run(started,
      { type: 'transfer' }, { type: 'attempt', correct: false },
      { type: 'switch', level: 'level2' },
      { type: 'transfer' }, { type: 'attempt', correct: true },
    )
    expect(result.stages).toEqual({ level1: 'predict', level2: 'complete', level3: 'transfer' })
    expect(result.session.level2.transferOutcome).toBe('post_lab_first_try')
    expect(result.session.level3.transferAttempts).toBe(1)
    expect(result.session.level1).toBe(started.session.level1)
  })
})
