import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, describe, expect, it, vi } from 'vitest'
import p1 from '../../pilot-data/p1-pilot-zh.json'
import p2 from '../../pilot-data/p2-pilot-zh.json'
import { levels, pairedTransfer } from '../data/levels'
import { createWorkspace, reduceWorkspace, type Action } from '../engine/workspace'
import { createSampleStudentSession, loadWorkspace } from '../utils/storage'
import { serializeSession } from '../utils/exportSession'
import { LocaleContext } from '../i18n/locale'
import DiagnosticReport from './DiagnosticReport'
import LevelCard from './LevelCard'
import SessionPanel from './SessionPanel'
import { BoundsView } from './labs/BoundsBoundaryLab'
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

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

function archivedWorkspace(session: typeof p1 | typeof p2, level1 = 'complete') {
  const raw = JSON.stringify({
    ...createWorkspace('pilot'), session,
    stages: { level1, level2: 'complete', level3: 'complete' },
    labInteracted: { level2: true, level3: true },
  })
  vi.stubGlobal('localStorage', { getItem: () => raw })
  return loadWorkspace('pilot')
}

describe('Prediction and lab screens', () => {
  it('balances answer positions and keeps the bounds prompt neutral', () => {
    const { level2, level3 } = levels
    expect(pairedTransfer.map(q => q.options)).toEqual([['2', '2.8', '3'], ['-5', '-4.25', '-4', '4']])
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
    ['level2', 'No match, a = 1', 'compare', 'equal5', 'assign0', 'Inspect both if (a == 5) and if (a = 0) above to continue.'],
    ['level3', 'Updates the last element (50) to 99', 'one_based', 'arr[2]', 'arr[-1]', 'Click an out-of-bounds boundary (arr[-1] or arr[5]) to continue.'],
  ] as const)('gates %s until all required states have been visited', (level, answer, rule, first, second, hint) => {
    const steps: Action[] = [{ type: 'switch', level }, { type: 'lock', answer }, reason(rule)]
    const locked = card(...steps)
    expect(text(locked)).toContain('Your initial prediction ' + answer)
    expect(locked).toContain(hint)
    expect(locked).toMatch(/disabled=""[^>]*>Continue to Transfer/)
    steps.push({ type: 'interact', visit: first })
    const partial = card(...steps)
    expect(partial).toMatch(/disabled=""[^>]*>Continue to Transfer/)
    if (level === 'level2') {
      expect(partial).toContain('aria-label="Visited"')
      expect(partial).toContain('aria-label="Not visited"')
    }
    const ready = card(...steps, { type: 'interact', visit: second })
    expect(ready).not.toContain(hint)
    expect(ready).not.toMatch(/disabled=""[^>]*>Continue to Transfer/)
  })

  it.each([-1, 5])('keeps only the opposite boundary active after selecting arr[%i]', index => {
    const html = renderToStaticMarkup(
      <BoundsView values={[10, 20, 99, 40, 50]} index={index} write={() => {}} reset={() => {}} />,
    )
    const buttons = html.match(/<button\b[^>]*>.*?<\/button>/gs) ?? []
    const cells = buttons.filter(button => button.includes('arr['))
    expect(cells).toHaveLength(7)
    const opposite = index === -1 ? 'arr[5]' : 'arr[-1]'
    expect(cells.filter(cell => !cell.includes('disabled=""')).map(text)).toEqual([expect.stringContaining(opposite)])
    for (const slot of cells.slice(1, -1)) expect(slot).toContain('disabled:opacity-50')
    expect(text(html)).toContain(index === -1 ? 'before the first element' : 'one-past-the-end pointer')
  })

  it('withholds the paired hint when only the archived single transfer was attempted', () => {
    const old = archivedWorkspace({
      ...p2, level1: { ...p2.level1, transferOutcome: 'attempted_unsolved' },
    }, 'transfer')
    const page = (state: typeof old) => text(renderToStaticMarkup(
      <LevelCard state={state} dispatch={() => {}} openReport={() => {}} />,
    ))
    expect(old.session.level1.transferAttempts).toBe(1)
    expect(page(old)).toContain('Part A')
    expect(page(old)).not.toContain('Try again.')
    expect(page(reduceWorkspace(old, { type: 'attempt', answer: '2 | -5' }))).toContain('Try again.')
  })

  it('distinguishes completed single-item sessions from new paired transfers', () => {
    const old = archivedWorkspace(p1)
    const oldCompletion = text(renderToStaticMarkup(<LevelCard state={old} dispatch={() => {}} openReport={() => {}} />))
    expect(oldCompletion).toContain('-19 / 5 = -3')
    expect(oldCompletion).not.toContain('delta / steps = -4')
    const current = text(card({ type: 'lock', answer: '2' }, reason('truncate'), { type: 'attempt', answer: '2 | -4' }))
    expect(current).toContain('a / b = 2 · delta / steps = -4')
    expect(current).not.toContain('-19 / 5')
  })
})

describe('Transfer reporting', () => {
  it.each(['en', 'zh'] as const)('separates both historical pilot traces from baseline and direct transfers in %s', locale => {
    const report = (trace: typeof p1 | typeof p2) => text(renderToStaticMarkup(
      <LocaleContext.Provider value={locale}>
        <DiagnosticReport session={archivedWorkspace(trace).session} sample={false} />
      </LocaleContext.Provider>,
    ))
    const zh = locale === 'zh'
    const label = zh ? '补救实验后迁移题首答正确率' : 'Post-Lab Remediation First-Try'
    const novice = report(p1)
    const experienced = report(p2)
    expect(novice).toContain(label + ' 3 / 3')
    expect(experienced).toContain(label + (zh ? ' 不适用' : ' N/A'))
    expect(experienced).toContain(zh ? '首答正确（未做实验）' : 'Direct First Try')
    expect(experienced.match(zh ? /初测已答对/g : /Baseline Correct/g)).toHaveLength(2)
    expect(experienced).not.toContain(zh ? '实验后首答正确' : 'Post-Lab First Try')
  })

  it('excludes baseline attempts even on a miss and never labels a retry as a first try', () => {
    const missed = run(
      { type: 'switch', level: 'level2' }, { type: 'lock', answer: 'Match, a = 5' }, reason('store'),
      { type: 'interact', visit: 'equal5' }, { type: 'interact', visit: 'assign0' },
      { type: 'transfer' }, { type: 'attempt', answer: 'else branch, x = 10' },
    )
    const retry = reduceWorkspace(missed, { type: 'attempt', answer: levels.level2.transfer.correct })
    for (const state of [missed, retry]) {
      const report = text(renderToStaticMarkup(<DiagnosticReport session={state.session} sample={false} />))
      expect(report).toContain('Post-Lab Remediation First-Try N/A')
      expect(report).not.toContain('Baseline Correct')
      expect(report).toContain(state === missed ? 'In progress' : 'Solved After Retry')
    }
  })

  it('counts unfinished lab attempts, excludes direct transfers and only counts solved levels as complete', () => {
    const { session } = run(
      { type: 'lock', answer: '2' }, reason('truncate'), { type: 'attempt', answer: '2 | -4' },
      { type: 'switch', level: 'level2' }, { type: 'lock', answer: 'No match, a = 1' }, reason('compare'),
      { type: 'interact', visit: 'equal5' }, { type: 'interact', visit: 'assign0' },
      { type: 'transfer' }, { type: 'attempt', answer: 'else branch, x = 10' },
      { type: 'switch', level: 'level3' }, { type: 'lock', answer: levels.level3.initial.options[0] }, reason('one_based'),
      { type: 'interact', visit: 'arr[5]' }, { type: 'transfer' }, { type: 'attempt', answer: levels.level3.transfer.correct },
    )
    const report = text(renderToStaticMarkup(<DiagnosticReport session={session} sample={false} />))
    expect(report).toContain('Levels Completed 2 / 3')
    expect(report).toContain('Post-Lab Remediation First-Try 1 / 2')
    expect(report).toContain('Direct First Try')
    expect(report).toContain('In progress')
    expect(JSON.parse(serializeSession(session)).level2.transferOutcome).toBe('attempted_unsolved')
  })

  it('includes an unfinished Level 1 lab route and excludes unattempted levels', () => {
    const { session } = run(
      { type: 'lock', answer: '2' }, reason('decimal'), { type: 'keep' },
      { type: 'reveal', answer: '3.5' }, { type: 'transfer' }, { type: 'attempt', answer: '2.8 | -4.25' },
    )
    const report = text(renderToStaticMarkup(<DiagnosticReport session={session} sample={false} />))
    expect(report).toContain('Levels Completed 0 / 3')
    expect(report).toContain('Post-Lab Remediation First-Try 0 / 1')
    expect(report).toContain('Mismatch kept')
  })

  it('counts retries once in the sample report', () => {
    const report = text(renderToStaticMarkup(<DiagnosticReport session={createSampleStudentSession()} sample />))
    expect(report).toContain('Levels Completed 3 / 3')
    expect(report).toContain('Post-Lab Remediation First-Try 2 / 3')
    expect(report).toContain('Solved After Retry')
  })
})

it.each(['en', 'zh'] as const)('opens a read-only JSON preview with explicit actions and no download in %s', locale => {
  const createUrl = vi.spyOn(URL, 'createObjectURL')
  const session = createSampleStudentSession(locale)
  const html = renderToStaticMarkup(
    <LocaleContext.Provider value={locale}>
      <SessionPanel panel="export" session={session} onClose={() => {}} onReset={() => {}} />
    </LocaleContext.Provider>,
  )
  expect(createUrl).not.toHaveBeenCalled()
  expect(html).toMatch(/<textarea[^>]*readOnly/i)
  expect(html).toContain(locale === 'zh' ? '下载 JSON' : 'Download JSON')
  expect(html).toContain(locale === 'zh' ? '复制 JSON' : 'Copy JSON')
  expect(html).not.toMatch(/Download requested|已请求下载|Copied!|已复制/)
  expect(html).toContain('2 | -4')
})
