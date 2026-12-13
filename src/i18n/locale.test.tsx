import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, describe, expect, it, vi } from 'vitest'
import App from '../App'
import LevelCard from '../components/LevelCard'
import DiagnosticReport from '../components/DiagnosticReport'
import DivisionCounterexample from '../components/labs/DivisionCounterexample'
import { levelIds, levels } from '../data/levels'
import { createWorkspace, reduceWorkspace } from '../engine/workspace'
import { createSampleStudentSession } from '../utils/storage'
import { getLevel, getPairedTransfer, optionLabel } from './levels'
import { LocaleContext, localeUrl, parseLocale } from './locale'

describe('Language selection', () => {
  afterEach(() => vi.unstubAllGlobals())

  it.each(['', '?pilot=1', '?lang=en', '?lang=', '?lang=fr', '?language=zh'])(
    'defaults to English for "%s"', search => expect(parseLocale(search)).toBe('en'),
  )

  it.each(['?lang=zh', '?pilot=1&lang=zh', '?lang=zh&pilot=1'])(
    'reads Simplified Chinese from "%s"', search => expect(parseLocale(search)).toBe('zh'),
  )

  it('preserves the Pages path, pilot mode, other parameters and hash on a round trip', () => {
    const url = 'https://example.org/c-lens/?pilot=1&group=a#demo'
    const zh = localeUrl(url, 'zh')
    expect(zh).toBe('https://example.org/c-lens/?pilot=1&group=a&lang=zh#demo')
    expect(localeUrl(zh, 'en')).toBe(url)
  })

  it('keeps the default Judge view English and the Chinese Pilot free of previews', () => {
    const view = (search: string) => {
      vi.stubGlobal('window', { location: { search } })
      return renderToStaticMarkup(<App />)
    }
    expect(view('')).toContain('Judge Spotlight')
    expect(view('?lang=zh')).toContain('评委演示')
    const pilot = view('?pilot=1&lang=zh')
    expect(pilot).toContain('锁定预测')
    expect(pilot).toContain('数组边界')
    expect(pilot).toContain('<button type="button" class="locale-toggle"')
    expect(pilot).not.toMatch(/评委演示|预览示例报告|Judge Spotlight|Sample Report|未定义行为|\bUB\b/)
  })
})

describe('Chinese diagnostics', () => {
  it.each(levelIds)('localizes %s without changing executable C, order, answers or IDs', id => {
    const en = levels[id]
    const zh = getLevel(id, 'zh')
    for (const step of ['initial', 'transfer'] as const) {
      const comments = /\/\/[^\n]*|\/\*.*?\*\//g
      expect(zh[step].code.replace(comments, '')).toBe(en[step].code.replace(comments, ''))
      for (const comment of zh[step].code.match(comments) ?? []) {
        expect(comment).toMatch(/\p{Script=Han}/u)
      }
      expect(zh[step].options).toEqual(en[step].options)
      for (const option of en[step].options) {
        expect(optionLabel(option, 'en')).toBe(option)
        if (id === 'level1') expect(optionLabel(option, 'zh')).toBe(option)
        else expect(optionLabel(option, 'zh')).toMatch(/\p{Script=Han}/u)
      }
    }
    expect(zh.transfer.correct).toBe(en.transfer.correct)
    expect(zh.reasons.map(r => r.id)).toEqual(en.reasons.map(r => r.id))
    expect(zh.reasons.every(r => /\p{Script=Han}/u.test(r.label))).toBe(true)
  })

  it('labels both Level 2 branches in Chinese without changing the English example', () => {
    const zh = getLevel('level2', 'zh').transfer.code
    expect(zh).toContain('/* if 分支 */')
    expect(zh).toContain('/* else 分支 */')
    expect(zh).not.toContain('branch')
    expect(levels.level2.transfer.code).toContain('/* if branch */')
  })

  it.each(['en', 'zh'] as const)('shows both transfer parts together with one optional explanation in %s', locale => {
    const zh = locale === 'zh'
    const parts = getPairedTransfer(locale)
    expect(parts.map(part => part.options)).toEqual([['2', '2.8', '3'], ['-5', '-4.25', '-4', '4']])
    expect(parts.map(part => part.correct)).toEqual(['2', '-4'])
    const locked = reduceWorkspace(createWorkspace('pilot', locale), { type: 'lock', answer: '2' })
    const ready = reduceWorkspace(locked, {
      type: 'reason', reasonId: 'truncate', confidence: 'certain', otherReasonText: '',
    })
    const html = renderToStaticMarkup(
      <LocaleContext.Provider value={locale}>
        <LevelCard state={ready} dispatch={() => {}} openReport={() => {}} />
      </LocaleContext.Provider>,
    )
    const visible = html.replace(/<[^>]*>/g, '')
    expect(visible).toContain('int a = 14, b = 5;')
    expect(visible).toContain('int delta = -17, steps = 4;')
    expect(visible).toContain(zh ? 'a / b 的值是多少？' : 'What is a / b?')
    expect(visible).toContain(zh ? 'delta / steps 的值是多少？' : 'What is delta / steps?')
    expect(visible).not.toMatch(/toward zero|向零截断/)
    const buttons = [...html.matchAll(/<button[^>]*aria-pressed="false"[^>]*>.*?<code>(.*?)<\/code><\/button>/g)]
    expect(buttons.map(match => match[1])).toEqual(parts.flatMap(part => part.options))
    expect(html.match(/<textarea/g)).toHaveLength(1)
    expect(visible).toContain(zh ? '（选填）' : '(optional)')
    expect(html).toMatch(/<button[^>]*disabled=""[^>]*>/)
    expect(visible).toContain(zh ? '检查答案' : 'Check Answers')
  })

  it('keeps the tab neutral and the shuffled reasons colloquial with Other last', () => {
    expect(getLevel('level3', 'zh').title).toBe('数组边界')
    const reasons = getLevel('level1', 'zh').reasons
    const state = reduceWorkspace(createWorkspace('pilot', 'zh'), { type: 'lock', answer: '2' })
    const html = renderToStaticMarkup(
      <LocaleContext.Provider value="zh">
        <LevelCard state={state} dispatch={() => {}} openReport={() => {}} />
      </LocaleContext.Provider>,
    )
    const labels = state.reasonOrder.map(id => reasons.find(reason => reason.id === id)!.label)
    expect(labels.at(-1)).toBe('其他（写下你的想法）…')
    expect(labels.join('')).not.toMatch(/整数除法|向零截断/)
    expect(html.match(/<button [^>]*class="pick">.*?<\/button>/g)?.map(pick => pick.replace(/<[^>]+>/g, ''))).toEqual(labels)
  })

  it('clarifies mismatches without giving away the next counterexample', () => {
    const state = reduceWorkspace(createWorkspace('pilot', 'zh'), { type: 'lock', answer: '2' })
    const mismatch = reduceWorkspace(state, {
      type: 'reason', reasonId: 'decimal', confidence: 'certain', otherReasonText: '',
    })
    const html = renderToStaticMarkup(
      <LocaleContext.Provider value="zh">
        <LevelCard state={mismatch} dispatch={() => {}} openReport={() => {}} />
      </LocaleContext.Provider>,
    )
    expect(html).toContain('约 2.33')
    expect(html).toContain('class="btn-primary">修改答案或理由')
    expect(html).toContain('class="btn-outline">保留并继续')
    expect(html).not.toContain('7.0 / 2')
  })

  it.each(['eight_div_three', 'neg_seven_div_three', 'ceil_pair', 'int_vs_float_pair'] as const)(
    'explains %s and cites C11 only after reveal', id => {
      const lab = (prediction: string | null) => renderToStaticMarkup(
        <LocaleContext.Provider value="zh">
          <DivisionCounterexample id={id} prediction={prediction} onReveal={() => {}} />
        </LocaleContext.Provider>,
      )
      expect(lab(null)).not.toMatch(/向零截断|C11/)
      expect(lab(id === 'neg_seven_div_three' ? '-3' : '3')).toMatch(/向零截断.*C11 §6.5.5/)
    },
  )

  it.each([['en', 'Right answer, non-C rule'], ['zh', '答案正确，但规则与 C 不符']] as const)(
    'waits for a counterexample prediction before showing the diagnostic flag in %s', (locale, flag) => {
      const session = createSampleStudentSession(locale)
      const report = () => renderToStaticMarkup(
        <LocaleContext.Provider value={locale}><DiagnosticReport session={session} sample={false} /></LocaleContext.Provider>,
      )
      expect(report()).toContain(flag)
      session.level1.counterexamplePrediction = null
      session.level1.counterexampleAlignedWithRule = null
      expect(report()).not.toContain(flag)
    },
  )

  it('uses Chinese labels in the report while preserving free text and source answers', () => {
    const session = createSampleStudentSession('zh')
    session.level2.explanationText = 'My own note 原文'
    const html = renderToStaticMarkup(
      <LocaleContext.Provider value="zh"><DiagnosticReport session={session} sample={false} /></LocaleContext.Provider>,
    )
    expect(html).toContain('补救实验后迁移题首答正确率')
    expect(html).toContain('2 / 3')
    expect(html).toContain('输出 No match，a = 1')
    expect(html).toContain('My own note 原文')
    expect(session.level2.initialAnswer).toBe('No match, a = 1')
  })
})
