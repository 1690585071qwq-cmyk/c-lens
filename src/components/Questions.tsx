import { useState, type Dispatch, type ReactNode } from 'react'
import { ArrowRight, Check, CircleAlert, CodeXml, LockKeyhole } from 'lucide-react'
import type { Question } from '../data/levels'
import { getConfidences, getLevel, getPairedTransfer, optionLabel } from '../i18n/levels'
import { useLocale } from '../i18n/locale'
import type { Action, Workspace } from '../engine/workspace'
import type { Confidence, LevelId } from '../types/diagnostic'

interface Props {
  state: Workspace
  dispatch: Dispatch<Action>
}

function CodeBlock({ code, compact = false }: { code: string; compact?: boolean }) {
  const zh = useLocale() === 'zh'
  if (code === '7 / 3' && !compact) {
    return (
      <div className="expression">
        <div className="flex items-center gap-2 text-[13px] font-medium text-slate-300">
          <CodeXml size={17} className="text-indigo-300" />
          <span>{zh ? 'C 表达式（两个操作数都是 int）' : 'C expression (both operands are int)'}</span>
        </div>
        <code className="block py-3 text-center text-[2.5rem] font-semibold leading-tight text-white">
          7 <span className="text-indigo-300">/</span> 3
        </code>
      </div>
    )
  }
  const parts = code.split(/(\/\/[^\n]*|\/\*.*?\*\/|"[^"]*"|\b(?:int|if|else|for)\b|\b\d+\b)/g)
  return (
    <pre className={`rounded-xl bg-slate-900 text-[13px] whitespace-pre-wrap text-slate-100 ${compact
      ? 'mt-3 px-4 py-2.5 leading-snug' : 'p-4 leading-relaxed sm:p-5 sm:text-[15px]'}`}>
      <code>{parts.map((part, i) => {
        if (i % 2 === 0) return part
        const color = part.startsWith('/') ? 'text-slate-400' : part.startsWith('"') ? 'text-teal-300'
          : /^\d/.test(part) ? 'text-amber-200' : 'text-indigo-300'
        return <span key={i} className={color}>{part}</span>
      })}</code>
    </pre>
  )
}

function Pick({ selected, onPick, children, compact = false }: {
  selected: boolean
  onPick: () => void
  children: ReactNode
  compact?: boolean
}) {
  return (
    <button type="button" aria-pressed={selected} onClick={onPick}
      className={compact ? 'pick min-h-12 justify-center gap-1.5 px-1 py-2 text-base font-semibold' : 'pick'}>
      <span className={compact ? 'radio-dot hidden lg:block' : 'radio-dot'} aria-hidden="true" />{children}
    </button>
  )
}

function QuestionPanel({ question, level, answer, onPick, children }: {
  question: Question
  level: LevelId
  answer: string | null
  onPick: (answer: string) => void
  children: ReactNode
}) {
  const locale = useLocale()
  const prediction = locale === 'zh' ? '你的预测' : 'Your prediction'
  const division = level === 'level1'
  const [before, after] = question.prompt.split('7 / 3')
  return (
    <div className="question-panel">
      <div>
        <h2 className="question-title">
          {division ? <>{before}<code>7 / 3</code>{after}</> : question.prompt}
        </h2>
        <CodeBlock code={question.code} />
      </div>
      <div className="flex min-w-0 flex-col">
        <div role="group" aria-label={prediction} className="flex grow flex-col">
          <h3 className="mb-3 text-[15px] font-semibold">{prediction}</h3>
          <div className={division ? 'numeric-options' : 'grid gap-2'}>
            {question.options.map(option => (
              <Pick key={option} selected={answer === option} onPick={() => onPick(option)}>
                {division ? <code>{option}</code> : optionLabel(option, locale)}
              </Pick>
            ))}
          </div>
        </div>
        {children}
      </div>
    </div>
  )
}

export function Prediction({ state: { active }, dispatch }: Props) {
  const locale = useLocale()
  const [answer, setAnswer] = useState<string | null>(null)
  return (
    <QuestionPanel question={getLevel(active, locale).initial} level={active} answer={answer} onPick={setAnswer}>
      <button
        type="button"
        className="btn-primary mt-5 w-full"
        disabled={answer === null}
        onClick={() => answer && dispatch({ type: 'lock', answer })}
      >
        <LockKeyhole size={17} /> {locale === 'zh' ? '锁定预测' : 'Lock In Prediction'} <ArrowRight size={17} className="ml-1" />
      </button>
    </QuestionPanel>
  )
}

export function Reason({ state, dispatch }: Props) {
  const locale = useLocale()
  const zh = locale === 'zh'
  const confidenceLabel = zh ? '有多大把握？' : 'Confidence'
  const [reason, setReason] = useState('')
  const [other, setOther] = useState('')
  const otherText = other.replace(/[\u200B-\u200D\uFEFF]/g, '').trim()
  const [confidence, setConfidence] = useState<Confidence | null>(null)
  const { active, session } = state
  const level = getLevel(active, locale)
  const reasons = active === 'level1'
    ? state.reasonOrder.map(id => level.reasons.find(item => item.id === id)!)
    : level.reasons
  return (
    <>
      <h2 className="text-2xl font-bold tracking-tight">{zh ? '你是怎么想的？' : 'How did you decide?'}</h2>
      <CodeBlock code={level.initial.code} compact />
      <p className="mt-2 text-sm text-slate-600">
        {zh ? '你的预测' : 'Your prediction'} <strong className="ml-1 text-slate-900">{optionLabel(session[active].initialAnswer, locale)}</strong>
      </p>
      <div className="mt-5 grid gap-2.5 md:grid-cols-2" role="group" aria-label={zh ? '理由' : 'Reason'}>
        {reasons.map(item => (
          <Pick key={item.id} selected={reason === item.id} onPick={() => setReason(item.id)}>{item.label}</Pick>
        ))}
      </div>
      {reason === 'other' && (
        <input type="text" aria-label={zh ? '你的理由' : 'Your reason'} placeholder={zh ? '写下你的想法' : 'Write how you did it'} className="text-field mt-3"
          value={other} maxLength={300} onChange={event => setOther(event.target.value)} />
      )}
      <div className="mt-6 flex flex-wrap items-end justify-between gap-5">
        <div role="group" aria-label={confidenceLabel}>
          <h3 className="mb-2 text-sm font-semibold">{confidenceLabel}</h3>
          <div className="flex flex-wrap gap-2">
            {getConfidences(locale).map(item => (
              <button type="button" className="confidence" key={item.id} aria-pressed={item.id === confidence}
                onClick={() => setConfidence(item.id)}>{item.label}</button>
            ))}
          </div>
        </div>
        <button type="button" className="btn-primary" disabled={!reason || !confidence || (reason === 'other' && !otherText)}
          onClick={() => confidence && dispatch({ type: 'reason', reasonId: reason, otherReasonText: otherText, confidence })}>
          {zh ? '继续' : 'Continue'} <ArrowRight size={17} />
        </button>
      </div>
    </>
  )
}

export function Transfer({ state: { active, session }, dispatch }: Props) {
  const locale = useLocale()
  const zh = locale === 'zh'
  const paired = active === 'level1'
  const question = getLevel(active, locale).transfer
  const questions = paired ? getPairedTransfer(locale) : [question]
  const [answers, setAnswers] = useState(() => questions.map(() => ''))
  const { transferAttempts } = session[active]
  // A migrated 1.0 attempt was on a different item and must not reveal the paired hint.
  const showHint = paired ? session.level1.transferHistory.length > 0 : transferAttempts > 0
  // Keep spaces in the live editor while saving a trimmed value to the record.
  const [draft, setDraft] = useState(session[active].explanationText)
  const controls = (
    <div className={paired ? 'md:flex md:flex-wrap md:items-end md:gap-x-4' : 'flex flex-col'}>
      <label className="mt-4 block grow text-sm font-semibold">
        {zh ? '用一句话说明你的思路' : 'Explain your rule in one sentence'} <span className="font-normal text-slate-500">{zh ? '（选填）' : '(optional)'}</span>
        <textarea className="text-field mt-2" rows={2} value={draft} maxLength={500}
          onChange={e => {
            setDraft(e.target.value)
            dispatch({ type: 'explain', text: e.target.value })
          }} />
      </label>
      {showHint && (
        <p role="alert" key={transferAttempts}
          className={`mt-3 flex items-start gap-2 rounded-lg bg-amber-50 p-3 text-sm text-amber-950 ${paired ? 'md:order-last md:w-full' : ''}`}>
          <CircleAlert size={17} className="mt-0.5 shrink-0" />
          <span><strong>{zh ? '再试一次。' : 'Try again.'}</strong> {question.hint}</span>
        </p>
      )}
      <button type="button" className="btn-primary mt-4 max-md:w-full" disabled={!answers.every(Boolean)} onClick={() => {
        dispatch({ type: 'attempt', answer: answers.join(' | ') })
        setAnswers(questions.map(() => ''))
      }}>
        <Check size={18} /> {zh ? '检查答案' : paired ? 'Check Answers' : 'Check Answer'}
      </button>
    </div>
  )

  if (!paired) {
    return (
      <QuestionPanel question={question} level={active} answer={answers[0]} onPick={value => setAnswers([value])}>
        {controls}
      </QuestionPanel>
    )
  }

  const partLabels = zh ? ['A 题 · 正数', 'B 题 · 负数'] : ['Part A · Positive', 'Part B · Negative']
  return (
    <>
      <div className="grid gap-5 md:grid-cols-2 md:gap-7">
        {questions.map((part, index) => (
          <div key={part.code} role="group" aria-labelledby={`transfer-part-${index}`} className="min-w-0">
            <h2 id={`transfer-part-${index}`} className="flex flex-wrap items-center gap-2 text-base font-semibold lg:text-lg">
              <span className="rounded-md bg-indigo-50 px-2 py-1 text-xs text-indigo-700">{partLabels[index]}</span>
              {part.prompt}
            </h2>
            <CodeBlock code={part.code} compact />
            <div className={`mt-3 grid gap-2 ${index === 0 ? 'grid-cols-3' : 'grid-cols-4'}`}>
              {part.options.map(option => (
                <Pick key={option} compact selected={answers[index] === option}
                  onPick={() => setAnswers(answers.map((answer, i) => i === index ? option : answer))}>
                  <code>{option}</code>
                </Pick>
              ))}
            </div>
          </div>
        ))}
      </div>
      {controls}
    </>
  )
}
