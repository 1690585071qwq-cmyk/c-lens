import { useEffect, useRef, type Dispatch } from 'react'
import { ArrowRight, Check, CheckCircle2, FlaskConical, GitFork, MessagesSquare } from 'lucide-react'
import { levelIds, levels } from '../data/levels'
import { evaluateLevel1 } from '../engine/divisionDiagnosis'
import type { Action, Workspace } from '../engine/workspace'
import type { DivisionRecord } from '../types/diagnostic'
import { Prediction, Reason, Transfer } from './Questions'
import DivisionCounterexample from './labs/DivisionCounterexample'
import AssignmentLab from './labs/AssignmentLab'
import BoundsBoundaryLab from './labs/BoundsBoundaryLab'

function Clarification({ record, dispatch }: { record: DivisionRecord; dispatch: Dispatch<Action> }) {
  const { initialAnswer, reasonId, confidence } = record
  if (!initialAnswer || !reasonId || !confidence) return null
  const { expectedValueByRule } = evaluateLevel1(initialAnswer, reasonId, confidence)
  return (
    <>
      <h2 className="flex items-center gap-2 text-xl font-bold tracking-tight"><MessagesSquare size={22} /> Check your rule</h2>
      <p className="my-5 rounded-xl border border-amber-200 bg-amber-50 p-5 leading-relaxed text-amber-950">
        Applying that rule to <code>7 / 3</code> gives <strong>{expectedValueByRule === '2.33' ? 'about 2.33' : expectedValueByRule}</strong>.
        You predicted <strong>{initialAnswer}</strong>.
        Would you like to adjust your answer or reason?
      </p>
      <div className="flex flex-wrap gap-3">
        <button type="button" className="btn-primary" onClick={() => dispatch({ type: 'revise' })}>Revise Answer / Reason</button>
        <button type="button" className="btn-outline" onClick={() => dispatch({ type: 'keep' })}>Keep It &amp; Continue</button>
      </div>
    </>
  )
}

function Steps({ state }: { state: Workspace }) {
  const { active, session, stages } = state
  const stage = stages[active]
  const skipped = active === 'level1' && session.level1.counterexampleId === 'none_go_transfer'
  const current = { predict: 0, reason: 0, mismatch: 0, lab: 1, transfer: 2, complete: 3 }[stage]
  return (
    <div className="card-heading">
      <div className="lab-badge">
        {active === 'level1' ? <GitFork size={15} className="rotate-90" /> : <FlaskConical size={15} />}
        {levels[active].badge}
      </div>
      <ol className="stepper" aria-label="Level progress">
        {['Predict', 'Counterexample', 'Transfer'].map((name, i) => {
          const bypassed = skipped && i === 1
          return (
            <li key={name} className={bypassed ? 'skipped' : current > i ? 'done' : ''} aria-current={current === i ? 'step' : undefined}>
              <span>{bypassed ? '–' : current > i ? <Check size={14} /> : i + 1}</span>
              {name}{bypassed && <span className="sr-only"> skipped</span>}
            </li>
          )
        })}
      </ol>
    </div>
  )
}

interface Props {
  state: Workspace
  dispatch: Dispatch<Action>
  openReport: () => void
}

export default function LevelCard({ state, dispatch, openReport }: Props) {
  const { active, session, stages } = state
  const { counterexampleId, counterexamplePrediction } = session.level1
  const stage = stages[active]
  const body = useRef<HTMLDivElement>(null)
  const key = active + stage + (active === 'level1' && counterexamplePrediction !== null ? '-revealed' : '')
  const previous = useRef(key)
  useEffect(() => {
    if (previous.current === key) return
    previous.current = key
    const element = body.current
    if (!element) return
    element.focus({ preventScroll: true })
    const rect = element.getBoundingClientRect()
    if (rect.top < 0 || rect.bottom > window.innerHeight) {
      element.parentElement?.scrollIntoView({ block: 'start' })
    }
  }, [key])

  const next = levelIds.find(level => stages[level] !== 'complete')
  const needsInteraction = active !== 'level1' && !state.labInteracted[active]
  const onInteract = () => dispatch({ type: 'interact' })
  return (
    <section className="level-card" aria-label={levels[active].title}>
      <Steps state={state} />
      <div key={key} ref={body} tabIndex={-1} className="card-content" aria-label={levels[active].title} role="group">
        {stage === 'predict' && <Prediction state={state} dispatch={dispatch} />}
        {stage === 'reason' && <Reason state={state} dispatch={dispatch} />}
        {stage === 'mismatch' && <Clarification record={session.level1} dispatch={dispatch} />}
        {stage === 'lab' && (
          <>
            {active === 'level1' && counterexampleId && counterexampleId !== 'none_go_transfer' && (
              <DivisionCounterexample id={counterexampleId} prediction={counterexamplePrediction}
                onReveal={answer => dispatch({ type: 'reveal', answer })} />
            )}
            {active !== 'level1' && (
              <p className="mb-4 rounded-lg bg-slate-50 px-4 py-2.5 text-sm text-slate-600">
                Your initial prediction <strong className="ml-1 text-slate-900">{session[active].initialAnswer}</strong>
              </p>
            )}
            {active === 'level2' && <AssignmentLab onInteract={onInteract} />}
            {active === 'level3' && <BoundsBoundaryLab onInteract={onInteract} />}
            {(active !== 'level1' || counterexamplePrediction !== null) && (
              <div className="mt-5 flex flex-wrap items-center justify-end gap-3">
                {needsInteraction && <p id="lab-hint" className="text-sm text-slate-600">Interact with the lab above to continue.</p>}
                <button type="button" className="btn-primary" disabled={needsInteraction}
                  aria-describedby={needsInteraction ? 'lab-hint' : undefined} onClick={() => dispatch({ type: 'transfer' })}>
                  Continue to Transfer <ArrowRight size={18} />
                </button>
              </div>
            )}
          </>
        )}
        {stage === 'transfer' && <Transfer state={state} dispatch={dispatch} />}
        {stage === 'complete' && (
          <div>
            <h2 className="flex items-center gap-2 text-2xl font-bold tracking-tight">
              <CheckCircle2 className="shrink-0 text-emerald-600" /> Level complete
            </h2>
            <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-950">
              <strong>{levels[active].transfer.correct}</strong>
              <p className="mt-1 text-sm">{levels[active].transfer.feedback}</p>
            </div>
            <div className="mt-5 flex flex-wrap justify-end gap-3">
              <button type="button" className={next ? 'btn-outline' : 'btn-primary'} onClick={openReport}>Diagnostic Report</button>
              {next && <button type="button" className="btn-primary" onClick={() => dispatch({ type: 'switch', level: next })}>
                {levels[next].title} <ArrowRight size={18} />
              </button>}
            </div>
          </div>
        )}
      </div>
    </section>
  )
}
