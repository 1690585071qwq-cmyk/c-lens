import { useState, type Dispatch, type ReactNode } from 'react'
import { ArrowRight, Check, CircleAlert, CodeXml, LockKeyhole } from 'lucide-react'
import { confidences, divisionReasons, levels, type Question } from '../data/levels'
import type { Action, Workspace } from '../engine/workspace'
import type { Confidence, LevelId } from '../types/diagnostic'

interface Props {
  state: Workspace
  dispatch: Dispatch<Action>
}

function CodeBlock({ code, compact = false }: { code: string; compact?: boolean }) {
  if (code === '7 / 3' && !compact) {
    return (
      <div className="expression">
        <div className="flex items-center gap-2 text-[13px] font-medium text-slate-300">
          <CodeXml size={17} className="text-indigo-300" />
          <span>C expression (both operands are int)</span>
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

function Pick({ selected, onPick, children }: {
  selected: boolean
  onPick: () => void
  children: ReactNode
}) {
  return (
    <button type="button" aria-pressed={selected} onClick={onPick} className="pick">
      <span className="radio-dot" aria-hidden="true" />{children}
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
  const division = level === 'level1'
  const first = question === levels.level1.initial
  return (
    <div className="question-panel">
      <div>
        <h2 className="question-title">
          {first ? <>What is the value of <code>7 / 3</code> in C?</> : question.prompt}
        </h2>
        <CodeBlock code={question.code} />
      </div>
      <div className="flex min-w-0 flex-col">
        <div role="group" aria-label="Your prediction" className="flex grow flex-col">
          <h3 className="mb-3 text-[15px] font-semibold">Your prediction</h3>
          <div className={division ? 'numeric-options' + (first ? '' : ' transfer-options') : 'grid gap-2'}>
            {question.options.map(option => (
              <Pick key={option} selected={answer === option} onPick={() => onPick(option)}>
                {division ? <code>{option}</code> : option}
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
  const [answer, setAnswer] = useState<string | null>(null)
  return (
    <QuestionPanel question={levels[active].initial} level={active} answer={answer} onPick={setAnswer}>
      <button
        type="button"
        className="btn-primary mt-5 w-full"
        disabled={answer === null}
        onClick={() => answer && dispatch({ type: 'lock', answer })}
      >
        <LockKeyhole size={17} /> Lock In Prediction <ArrowRight size={17} className="ml-1" />
      </button>
    </QuestionPanel>
  )
}

export function Reason({ state, dispatch }: Props) {
  const [reason, setReason] = useState('')
  const [other, setOther] = useState('')
  const otherText = other.replace(/[\u200B-\u200D\uFEFF]/g, '').trim()
  const [confidence, setConfidence] = useState<Confidence | null>(null)
  const { active, session } = state
  const reasons = active === 'level1'
    ? state.reasonOrder.map(id => divisionReasons.find(item => item.id === id)!)
    : levels[active].reasons
  return (
    <>
      <h2 className="text-2xl font-bold tracking-tight">How did you decide?</h2>
      <CodeBlock code={levels[active].initial.code} compact />
      <p className="mt-2 text-sm text-slate-600">
        Your prediction <strong className="ml-1 text-slate-900">{session[active].initialAnswer}</strong>
      </p>
      <div className="mt-5 grid gap-2.5 md:grid-cols-2" role="group" aria-label="Reason">
        {reasons.map(item => (
          <Pick key={item.id} selected={reason === item.id} onPick={() => setReason(item.id)}>{item.label}</Pick>
        ))}
      </div>
      {reason === 'other' && (
        <input type="text" aria-label="Your reason" placeholder="Write how you did it" className="text-field mt-3"
          value={other} maxLength={300} onChange={event => setOther(event.target.value)} />
      )}
      <div className="mt-6 flex flex-wrap items-end justify-between gap-5">
        <div role="group" aria-label="Confidence">
          <h3 className="mb-2 text-sm font-semibold">Confidence</h3>
          <div className="flex flex-wrap gap-2">
            {confidences.map(item => (
              <button type="button" className="confidence" key={item.id} aria-pressed={item.id === confidence}
                onClick={() => setConfidence(item.id)}>{item.label}</button>
            ))}
          </div>
        </div>
        <button type="button" className="btn-primary" disabled={!reason || !confidence || (reason === 'other' && !otherText)}
          onClick={() => confidence && dispatch({ type: 'reason', reasonId: reason, otherReasonText: otherText, confidence })}>
          Continue <ArrowRight size={17} />
        </button>
      </div>
    </>
  )
}

export function Transfer({ state: { active, session }, dispatch }: Props) {
  const [answer, setAnswer] = useState<string | null>(null)
  const question = levels[active].transfer
  const { transferAttempts } = session[active]
  // Keep spaces in the live editor while saving a trimmed value to the record.
  const [draft, setDraft] = useState(session[active].explanationText)
  return (
    <QuestionPanel question={question} level={active} answer={answer} onPick={setAnswer}>
      <label className="mt-4 block text-sm font-semibold">
        Explain your rule in one sentence <span className="font-normal text-slate-500">(optional)</span>
        <textarea className="text-field mt-2" rows={2} value={draft} maxLength={500}
          onChange={e => {
            setDraft(e.target.value)
            dispatch({ type: 'explain', text: e.target.value })
          }} />
      </label>
      {transferAttempts > 0 && (
        <p role="alert" key={transferAttempts} className="mt-3 flex items-start gap-2 rounded-lg bg-amber-50 p-3 text-sm text-amber-950">
          <CircleAlert size={17} className="mt-0.5 shrink-0" />
          <span><strong>Try again.</strong> {question.hint}</span>
        </p>
      )}
      <button type="button" className="btn-primary mt-4" disabled={!answer} onClick={() => {
        dispatch({ type: 'attempt', correct: answer === question.correct })
        setAnswer(null)
      }}>
        <Check size={18} /> Check Answer
      </button>
    </QuestionPanel>
  )
}
