import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { levels } from '../data/levels'
import { createWorkspace, reduceWorkspace, type Action } from '../engine/workspace'
import { createSampleStudentSession } from '../utils/storage'
import { serializeSession } from '../utils/exportSession'
import DiagnosticReport from './DiagnosticReport'
import LevelCard from './LevelCard'
import DivisionCounterexample, { CounterexampleComparison } from './labs/DivisionCounterexample'

function run(...actions: Action[]) {
  return actions.reduce(reduceWorkspace, createWorkspace('pilot'))
}

function card(...actions: Action[]) {
  return renderToStaticMarkup(<LevelCard state={run(...actions)} dispatch={() => {}} openReport={() => {}} />)
}

function text(html: string) {
  return html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')
}

const reason = (reasonId: string): Action =>
  ({ type: 'reason', reasonId, confidence: 'certain', otherReasonText: '' })

describe('Prediction and lab screens', () => {
  it('balances answer positions and keeps the bounds prompt neutral', () => {
    const { level1, level2, level3 } = levels
    expect(level1.transfer.options).toEqual(['-4', '-3.8', '-3', '3'])
    expect(level3.title).toBe('Array Bounds')
    expect(level3.transfer.prompt).toBe('What happens when this loop runs?')
    expect(level3.transfer.correct).toContain('Reads and writes out of bounds at scores[4]')
    for (const [level, answer, rule] of [
      [level2, 'Match, a = 5', 'store'],
      [level3, 'Undefined behavior (no guaranteed outcome)', 'outside'],
    ] as const) {
      expect(level.initial.options.indexOf(answer)).toBeGreaterThan(0)
      expect(level.reasons.findIndex(r => r.id === rule)).toBeGreaterThan(0)
      expect(level.reasons.at(-1)?.id).toBe('other')
      expect(level.transfer.options.indexOf(level.transfer.correct)).toBeGreaterThan(0)
    }
  })

  it('locks predictions before showing reasons and keeps the original code above the answer', () => {
    expect(card()).toMatch(/<button[^>]*disabled=""[^>]*>.*Lock In Prediction/s)
    expect(card()).not.toContain('How did you decide?')
    const page = text(card({ type: 'switch', level: 'level2' }, { type: 'lock', answer: 'No match, a = 1' }))
    expect(page).toMatch(/How did you decide\?.*printf.*Your prediction No match, a = 1/)
  })

  it('clarifies approximate values without revealing the next comparison', () => {
    const page = card({ type: 'lock', answer: '2' }, reason('decimal'))
    expect(page).toContain('about 2.33')
    expect(page).toContain('class="btn-primary">Revise Answer / Reason')
    expect(page).toContain('class="btn-outline">Keep It &amp; Continue')
    expect(page).not.toContain('7.0 / 2')
  })

  it('highlights the result for the expression that was asked', () => {
    const page = renderToStaticMarkup(
      <DivisionCounterexample id="int_vs_float_pair" prediction="3.5" onReveal={() => {}} />,
    )
    expect(text(page)).toContain('You predicted 7 / 2 = 3.5 — in C, 7 / 2 is 3')
    expect(page).toMatch(/bg-indigo-50.*7\.0 \/ 2 = 3\.5.*bg-emerald-50.*C result.*7 \/ 2 = 3/s)
    expect(page).toContain('C11 §6.5.5, §6.3.1.8')
  })

  it.each(['eight_div_three', 'ceil_pair', 'int_vs_float_pair'] as const)(
    'connects %s to negative division only after reveal',
    id => {
      const pre = renderToStaticMarkup(<DivisionCounterexample id={id} prediction={null} onReveal={() => {}} />)
      const reveal = renderToStaticMarkup(<CounterexampleComparison id={id} />)
      expect(pre).not.toContain('toward zero')
      expect(reveal).toContain('toward zero—even for negative numbers')
    },
  )

  it('explains the number line outside the decorative graphic', () => {
    const page = renderToStaticMarkup(<CounterexampleComparison id="neg_seven_div_three" />)
    expect(page).toMatch(/<p[^>]*>In arithmetic, -7 \/ 3 ≈ -2.33/)
  })

  it.each([
    ['level2', 'No match, a = 1', 'compare'],
    ['level3', 'Updates the last element (50) to 99', 'one_based'],
  ] as const)('gates %s until the learner interacts', (level, answer, rule) => {
    const steps: Action[] = [{ type: 'switch', level }, { type: 'lock', answer }, reason(rule)]
    const locked = card(...steps)
    expect(text(locked)).toContain('Your initial prediction ' + answer)
    expect(locked).toContain('Interact with the lab above to continue.')
    expect(locked).toMatch(/disabled=""[^>]*>Continue to Transfer/)
    expect(card(...steps, { type: 'interact' })).not.toContain('disabled=""')
  })
})

describe('Transfer reporting', () => {
  it('counts unfinished lab attempts, excludes direct transfers and only counts solved levels as complete', () => {
    const { session } = run(
      { type: 'lock', answer: '2' }, reason('truncate'), { type: 'attempt', correct: true },
      { type: 'switch', level: 'level2' }, { type: 'lock', answer: 'Match, a = 5' }, reason('store'),
      { type: 'interact' }, { type: 'transfer' }, { type: 'attempt', correct: false },
      { type: 'switch', level: 'level3' }, { type: 'lock', answer: levels.level3.initial.options[0] }, reason('one_based'),
      { type: 'interact' }, { type: 'transfer' }, { type: 'attempt', correct: true },
    )
    const report = text(renderToStaticMarkup(<DiagnosticReport session={session} sample={false} />))
    expect(report).toContain('Levels Completed 2 / 3')
    expect(report).toContain('Post-Lab First-Try Transfer 1 / 2')
    expect(report).toContain('Direct First Try')
    expect(report).toContain('In progress')
    expect(JSON.parse(serializeSession(session)).level2.transferOutcome).toBe('attempted_unsolved')
  })

  it('includes an unfinished Level 1 lab route and excludes unattempted levels', () => {
    const { session } = run(
      { type: 'lock', answer: '2' }, reason('decimal'), { type: 'keep' },
      { type: 'reveal', answer: '3.5' }, { type: 'transfer' }, { type: 'attempt', correct: false },
    )
    const report = text(renderToStaticMarkup(<DiagnosticReport session={session} sample={false} />))
    expect(report).toContain('Levels Completed 0 / 3')
    expect(report).toContain('Post-Lab First-Try Transfer 0 / 1')
    expect(report).toContain('Mismatch kept')
  })

  it('counts retries once in the sample report', () => {
    const report = text(renderToStaticMarkup(<DiagnosticReport session={createSampleStudentSession()} sample />))
    expect(report).toContain('Levels Completed 3 / 3')
    expect(report).toContain('Post-Lab First-Try Transfer 2 / 3')
    expect(report).toContain('Solved After Retry')
  })
})
