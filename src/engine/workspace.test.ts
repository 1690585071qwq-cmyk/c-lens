import { describe, expect, it } from 'vitest'
import type { Confidence } from '../types/diagnostic'
import { levels } from '../data/levels'
import { createWorkspace, isBaselineCorrect, reduceWorkspace, type Action, type Workspace } from './workspace'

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
      { type: 'transfer' }, { type: 'explain', text: '向零截断' }, { type: 'attempt', answer: '3 | -4' },
      { type: 'switch', level: 'level2' }, { type: 'lock', answer: 'No match, a = 1' },
      reason('other', 'certain', 'I compared the numbers.'), { type: 'interact', visit: 'equal5' },
    )
    const switched = run(before, { type: 'locale', locale: 'zh' })
    expect(before.session.locale).toBe('en')
    expect(switched).toEqual({ ...before, session: { ...before.session, locale: 'zh' } })
    expect(switched.reasonOrder).toBe(before.reasonOrder)
    expect(switched.session.level2.labVisitedStates).toEqual(['equal5'])
    expect(switched.session.level1).toBe(before.session.level1)
    expect(switched.session.level2).toBe(before.session.level2)
    expect(run(switched, { type: 'locale', locale: 'zh' })).toBe(switched)
    expect(run(switched, { type: 'locale', locale: 'en' })).toEqual(before)
  })

  it('requires a locked prediction and keeps that value fixed through reasoning', () => {
    const start = createWorkspace('pilot')
    expect(start.session.mode).toBe('pilot')
    expect(start.reasonOrder.at(-1)).toBe('other')
    expect(run(start, { type: 'switch', level: 'level1' }, { type: 'interact', visit: 'assign0' })).toBe(start)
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
    const retry = run(ready, { type: 'attempt', answer: '2 | -5' })
    expect(retry.stages.level1).toBe('transfer')
    expect(retry.session.level1).toMatchObject({ transferAttempts: 1, transferOutcome: 'attempted_unsolved' })
    const done = run(retry, { type: 'explain', text: '  Drop the fraction.  ' }, { type: 'attempt', answer: '2 | -4' })
    expect(done.stages.level1).toBe('complete')
    expect(done.session.level1).toMatchObject({
      transferAttempts: 2,
      transferHistory: ['2 | -5', '2 | -4'],
      transferOutcome: 'solved_after_retry',
      explanationText: 'Drop the fraction.',
    })
    expect(run(done, { type: 'attempt', answer: '2 | -4' }, { type: 'explain', text: '' })).toBe(done)
  })

  it('accepts only a complete selection from each part and counts the pair once', () => {
    const ready = run(createWorkspace('pilot'), { type: 'lock', answer: '2' }, reason('truncate'))
    for (const answer of ['2', '-4', '2 | ', ' | -4', '2 | -3', '2 | -4 | 4', '3 | -4.2']) {
      expect(run(ready, { type: 'attempt', answer })).toBe(ready)
    }
    const wrong = run(ready, { type: 'attempt', answer: '3 | -4' })
    expect(wrong.stages.level1).toBe('transfer')
    expect(wrong.session.level1.transferAttempts).toBe(1)
    expect(ready.session.level1.transferHistory).toEqual([])
  })

  it('keeps repeated wrong submissions in progress and saves trimmed optional explanations', () => {
    const ready = run(createWorkspace('pilot'),
      { type: 'lock', answer: '2' }, reason('floor'), { type: 'reveal', answer: '-3' }, { type: 'transfer' },
    )
    expect(run(ready, { type: 'explain', text: '  ' })).toBe(ready)
    const unsolved = run(ready,
      { type: 'attempt', answer: '2 | -5' }, { type: 'explain', text: '  I rounded down.  ' },
      { type: 'attempt', answer: '2 | -5' },
    )
    expect(unsolved.session.level1).toMatchObject({
      transferAttempts: 2, transferOutcome: 'attempted_unsolved', explanationText: 'I rounded down.',
    })
    const solved = run(unsolved, { type: 'explain', text: '  ' }, { type: 'attempt', answer: '2 | -4' })
    expect(solved.session.level1.transferHistory).toEqual(['2 | -5', '2 | -5', '2 | -4'])
    expect(solved.session.level1).toMatchObject({
      transferAttempts: 3, transferOutcome: 'solved_after_retry', explanationText: '',
    })
  })

  it.each([['3', true], ['2', false]] as const)(
    'records only the first prediction of %s before revealing the example',
    (answer, aligned) => {
      const lab = run(createWorkspace('default'), { type: 'lock', answer: '2' }, reason('round'))
      expect(lab.stages.level1).toBe('lab')
      expect(run(lab, { type: 'interact', visit: 'arr[-1]' }, { type: 'transfer' })).toBe(lab)
      const revealed = run(lab, { type: 'reveal', answer })
      expect(run(revealed, { type: 'reveal', answer: '2' })).toBe(revealed)
      const done = run(revealed, { type: 'transfer' }, { type: 'attempt', answer: '2 | -4' })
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
    const revised = run(mismatch, { type: 'revise' })
    const snapshot = { answer: '3', reasonId: 'floor', confidence: 'certain', expectedValueByRule: '2' }
    expect(revised.reasonOrder).toBe(start.reasonOrder)
    expect(revised.stages.level1).toBe('predict')
    expect(revised.session.level1).toEqual({ ...start.session.level1, initialMismatchSnapshot: snapshot })
    const second = run(revised, { type: 'lock', answer: '2' }, reason('decimal'), { type: 'revise' },
      { type: 'lock', answer: '2' }, reason('truncate'))
    expect(second.session.level1.initialMismatchSnapshot).toEqual(snapshot)
    expect(second.session.level1.reasonId).toBe('truncate')
    const kept = run(mismatch, { type: 'keep' }, { type: 'reveal', answer: '3.5' })
    expect(kept.stages.level1).toBe('lab')
    expect(kept.session.level1).toMatchObject({
      mismatchClarified: true,
      initialMismatchSnapshot: null,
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

  it.each([['assign0', 'equal5'], ['equal5', 'assign0']])('requires both assignment comparisons, starting with %s', (first, next) => {
    const lab = run(createWorkspace('pilot'), { type: 'switch', level: 'level2' },
      { type: 'lock', answer: 'No match, a = 1' }, reason('compare'))
    expect(run(lab, { type: 'interact', visit: 'arr[5]' })).toBe(lab)
    const half = run(lab, { type: 'interact', visit: first }, { type: 'interact', visit: 'assign5' })
    expect(run(half, { type: 'interact', visit: first }, { type: 'transfer' })).toBe(half)
    const ready = run(half, { type: 'interact', visit: next }, { type: 'transfer' })
    expect(ready.stages.level2).toBe('transfer')
    expect(ready.session.level2.labVisitedStates).toEqual([first, 'assign5', next])
    expect(lab.session.level2.labVisitedStates).toEqual([])
  })

  it.each(['arr[-1]', 'arr[5]'])('requires an actual boundary such as %s, even after all five valid writes', boundary => {
    const lab = run(createWorkspace('pilot'), { type: 'switch', level: 'level3' },
      { type: 'lock', answer: levels.level3.initial.options[1] }, reason('grow'))
    expect(run(lab, { type: 'interact', visit: 'arr[6]' }, { type: 'interact', visit: 'equal5' })).toBe(lab)
    const visits = ['arr[0]', 'arr[1]', 'arr[2]', 'arr[3]', 'arr[4]']
    const valid = run(lab, ...visits.map((visit): Action => ({ type: 'interact', visit })))
    expect(run(valid, { type: 'transfer' })).toBe(valid)
    const ready = run(valid, { type: 'interact', visit: boundary }, { type: 'transfer' })
    expect(ready.stages.level3).toBe('transfer')
    expect(ready.session.level3.labVisitedStates).toEqual([...visits, boundary])
  })

  it('requires separate evidence in each lab and remembers it across level switches', () => {
    const started = run(createWorkspace('pilot'),
      { type: 'switch', level: 'level2' },
      { type: 'interact', visit: 'equal5' },
      { type: 'lock', answer: 'Match, a = 5' }, reason('store'),
      { type: 'switch', level: 'level3' },
      { type: 'lock', answer: 'Updates the last element (50) to 99' }, reason('one_based'),
    )
    expect(started.stages).toEqual({ level1: 'predict', level2: 'lab', level3: 'lab' })
    expect(run(started, { type: 'transfer' })).toBe(started)
    const interacted = run(started, { type: 'interact', visit: 'arr[5]' })
    expect(interacted.session.level2.labVisitedStates).toEqual([])
    expect(interacted.session.level3.labVisitedStates).toEqual(['arr[5]'])
    expect(run(interacted, { type: 'interact', visit: 'arr[5]' })).toBe(interacted)
    const level2 = run(interacted, { type: 'switch', level: 'level2' })
    expect(run(level2, { type: 'transfer' })).toBe(level2)
    const result = run(level2,
      { type: 'interact', visit: 'equal5' }, { type: 'interact', visit: 'assign0' }, { type: 'transfer' },
      { type: 'attempt', answer: levels.level2.transfer.correct },
      { type: 'switch', level: 'level3' },
      { type: 'transfer' }, { type: 'attempt', answer: levels.level3.transfer.options[1] },
    )
    expect(result.stages).toEqual({ level1: 'predict', level2: 'complete', level3: 'transfer' })
    expect(result.session.level2.transferOutcome).toBe('post_lab_first_try')
    expect(result.session.level3.transferAttempts).toBe(1)
    expect(result.session.level3.transferOutcome).toBe('attempted_unsolved')
    expect(result.session.level2.transferHistory).toEqual(['if branch, x = -2'])
    expect(result.session.level3.transferHistory).toEqual([levels.level3.transfer.options[1]])
    expect(result.session).not.toHaveProperty('labInteracted')
    expect(result.session.level1).toBe(started.session.level1)
  })

  it.each([
    ['level2', 'Match, a = 5', 'store', 'compare'],
    ['level3', 'Undefined behavior (no guaranteed outcome)', 'outside', 'checked'],
  ] as const)('requires answer, matching reason and certainty together for %s baseline', (id, initialAnswer, reasonId, wrong) => {
    const record = { ...createWorkspace('pilot').session[id], initialAnswer, reasonId, confidence: 'certain' as const }
    expect(isBaselineCorrect(id, record)).toBe(true)
    expect(isBaselineCorrect(id, { ...record, initialAnswer: levels[id].initial.options[0] })).toBe(false)
    expect(isBaselineCorrect(id, { ...record, reasonId: wrong })).toBe(false)
    expect(isBaselineCorrect(id, { ...record, confidence: 'somewhat_sure' })).toBe(false)
    expect(isBaselineCorrect(id, { ...record, confidence: 'guessing' })).toBe(false)
  })
})
