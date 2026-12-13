import { BookOpenCheck, CheckCircle2, GitCompareArrows, Info } from 'lucide-react'
import { confidences, levels, levelIds } from '../data/levels'
import { examples } from '../data/counterexamples'
import type { LevelRecord, SessionRecord } from '../types/diagnostic'

function transferLabel(record: LevelRecord, direct: boolean) {
  if (record.transferOutcome === 'post_lab_first_try') return direct ? 'Direct First Try' : 'Post-Lab First Try'
  if (record.transferOutcome === 'solved_after_retry') return 'Solved After Retry'
  return record.transferOutcome === 'attempted_unsolved' ? 'In progress' : 'Not started'
}

const columns = [
  'Level & Type',
  'Initial Prediction, Reason & Confidence',
  'Counterexample Alignment',
  'Transfer Outcome',
  'Learner Explanation',
]

export default function DiagnosticReport({ session, sample }: { session: SessionRecord; sample: boolean }) {
  const { level1 } = session
  const direct = level1.counterexampleId === 'none_go_transfer'
  const completed = levelIds.filter(id => {
    const { transferOutcome } = session[id]
    return transferOutcome === 'post_lab_first_try' || transferOutcome === 'solved_after_retry'
  })
  const attemptedAfterLab = levelIds.filter(id =>
    session[id].transferAttempts > 0 && !(id === 'level1' && direct))
  const firstTry = attemptedAfterLab.filter(id => session[id].transferOutcome === 'post_lab_first_try')
  const aligned = level1.counterexampleAlignedWithRule
  const alignment = aligned === null ? 'N/A' : aligned ? 'Aligned' : 'Not Aligned'
  const metrics = [
    { label: 'Levels Completed', value: `${completed.length} / 3`, Icon: CheckCircle2 },
    { label: 'Rule-Prediction Alignment', value: alignment, Icon: GitCompareArrows },
    { label: 'Post-Lab First-Try Transfer', value: `${firstTry.length} / ${attemptedAfterLab.length}`, Icon: BookOpenCheck },
  ]
  const rightAnswerWrongRule = level1.initialAnswer === '2' && level1.routeClassification === 'consistent_misconception'
  return (
    <>
      {sample && (
        <p className="sample-note mb-4 rounded-lg bg-indigo-50 p-3 text-sm font-medium text-indigo-900">
          This fictional example leaves your session and export unchanged.
        </p>
      )}
      <dl className="report-metrics mb-5 grid gap-3 md:grid-cols-3">
        {metrics.map(({ label, value, Icon }) => (
          <div key={label} className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 md:block">
            <dt className="flex items-center gap-2 text-[13px] font-medium text-slate-600">
              <Icon size={17} className="text-indigo-600" /> {label}
            </dt>
            <dd className="text-xl font-bold tracking-tight whitespace-nowrap md:mt-2 md:text-2xl">{value}</dd>
          </div>
        ))}
      </dl>
      <table className="report-table">
        <thead><tr>{columns.map(column => <th key={column} scope="col">{column}</th>)}</tr></thead>
        <tbody>
          {levelIds.map((id, index) => {
            const level = levels[id]
            const record = session[id]
            const skippedLab = id === 'level1' && direct
            const reason = record.reasonId === 'other' ? record.otherReasonText
              : level.reasons.find(item => item.id === record.reasonId)?.label
            const confidence = confidences.find(item => item.id === record.confidence)?.label
            return (
              <tr key={id}>
                <th scope="row">
                  <span className="text-indigo-700">Level {index + 1}</span>
                  <strong className="block text-sm text-slate-900">{level.title}</strong>
                  <span className="mt-1 block text-xs text-slate-500">{level.badge}</span>
                </th>
                <td data-label={columns[1]}>
                  <strong>{record.initialAnswer ?? 'Not started'}</strong>
                  {reason && <p className="my-1">{reason}</p>}
                  {confidence && <span className="text-slate-500">{confidence}</span>}
                  {id === 'level1' && (
                    <>
                      {rightAnswerWrongRule && <p className="flag">Right answer, non-C rule</p>}
                      {level1.mismatchClarified && <p className="flag">Mismatch kept</p>}
                      {level1.routeClassification === 'mismatch' && !level1.mismatchClarified && <p className="flag">Awaiting clarification</p>}
                      {skippedLab && <p className="mt-1 text-xs">Went directly to transfer</p>}
                    </>
                  )}
                </td>
                <td data-label={columns[2]}>
                  <strong>{id === 'level1' ? alignment : 'N/A'}</strong>
                  {id === 'level1' && level1.counterexamplePrediction !== null && level1.counterexampleId && level1.counterexampleId !== 'none_go_transfer' && (
                    <p className="mt-1">
                      Predicted <code className="whitespace-nowrap">
                        {examples[level1.counterexampleId].expression}
                        {' = '}{level1.counterexamplePrediction}
                      </code>
                    </p>
                  )}
                </td>
                <td data-label={columns[3]}>
                  <strong className={!skippedLab && record.transferOutcome === 'post_lab_first_try' ? 'text-emerald-700' : ''}>
                    {transferLabel(record, skippedLab)}
                  </strong>
                  {record.transferAttempts > 0 && (
                    <p className="mt-1 text-slate-500">{record.transferAttempts} {record.transferAttempts === 1 ? 'attempt' : 'attempts'}</p>
                  )}
                </td>
                <td data-label={columns[4]}>{record.explanationText.trim() || '—'}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
      <div className="report-notes mt-5 flex gap-2 text-[13px] leading-relaxed text-slate-600">
        <Info size={16} className="mt-0.5" />
        <div>
          <p>Alignment compares the Level 1 prediction with the stated non-C rule. N/A means no comparison is available.</p>
          <p className="mt-1">The first-try rate includes all levels attempted after a lab, even those still in progress. Direct transfers are excluded.</p>
          <p className="mt-1">Transfer measures immediate use of a rule. Long-term retention requires delayed follow-up testing.</p>
        </div>
      </div>
    </>
  )
}
