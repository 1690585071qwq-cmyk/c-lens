import { BookOpenCheck, CheckCircle2, GitCompareArrows, Info } from 'lucide-react'
import { levelIds } from '../data/levels'
import { examples } from '../data/counterexamples'
import { isBaselineCorrect } from '../engine/workspace'
import { getLevel, optionLabel, getConfidences } from '../i18n/levels'
import { useLocale } from '../i18n/locale'
import type { SessionRecord } from '../types/diagnostic'

const reportText = {
  en: {
    columns: [
      'Level & Type',
      'Initial Prediction, Reason & Confidence',
      'Counterexample Alignment',
      'Transfer Outcome',
      'Learner Explanation',
    ],
    transfer: {
      not_started: 'Not started',
      attempted_unsolved: 'In progress',
      post_lab_first_try: 'Post-Lab First Try',
      solved_after_retry: 'Solved After Retry',
    },
    directFirstTry: 'Direct First Try',
    baseline: 'Baseline Correct',
    completed: 'Levels Completed',
    alignment: 'Rule-Prediction Alignment',
    firstTry: 'Post-Lab Remediation First-Try',
    unavailable: 'N/A',
    aligned: 'Aligned',
    notAligned: 'Not Aligned',
    sample: 'This fictional example leaves your session and export unchanged.',
    wrongRule: 'Right answer, non-C rule',
    kept: 'Mismatch kept',
    pending: 'Awaiting clarification',
    skipped: 'Went directly to transfer',
    predicted: 'Predicted',
    alignmentNote: 'Alignment compares the Level 1 prediction with the stated non-C rule. N/A means no comparison is available.',
    firstTryNote: 'Remediation counts attempted transfers, including unfinished ones. It excludes direct transfers and certain, correct starting answers with matching reasons.',
    transferNote: 'Transfer measures immediate use of a rule. Long-term retention requires delayed follow-up testing.',
  },
  zh: {
    columns: ['关卡与类型', '初始预测、理由与把握程度', '反例预测与规则是否一致', '迁移题结果', '学习者的解释'],
    transfer: {
      not_started: '未开始',
      attempted_unsolved: '进行中',
      post_lab_first_try: '实验后首答正确',
      solved_after_retry: '重试后答对',
    },
    directFirstTry: '首答正确（未做实验）',
    baseline: '初测已答对',
    completed: '已完成关卡',
    alignment: '预测与规则是否一致',
    firstTry: '补救实验后迁移题首答正确率',
    unavailable: '不适用',
    aligned: '一致',
    notAligned: '不一致',
    sample: '这是虚构的示例，不会影响你的会话或导出内容。',
    wrongRule: '答案正确，但规则与 C 不符',
    kept: '已保留不一致的答案和理由',
    pending: '待澄清',
    skipped: '已跳过实验，直接进入迁移题',
    predicted: '预测',
    alignmentNote: '第 1 关中，若所选规则与 C 不符，报告会检查反例预测是否符合该规则。无法比较时显示“不适用”。',
    firstTryNote: '补救统计包括已尝试但尚未答对的迁移题。跳过实验的关卡，以及初测答案和理由都正确且选择“很确定”的关卡，均不计入。',
    transferNote: '迁移题考查学习者能否立即运用规则。要了解长期记忆效果，还需隔一段时间再测。',
  },
}

export default function DiagnosticReport({ session, sample }: { session: SessionRecord; sample: boolean }) {
  const locale = useLocale()
  const zh = locale === 'zh'
  const labels = reportText[locale]
  const { columns } = labels
  const confidences = getConfidences(locale)
  const { level1 } = session
  const direct = level1.counterexampleId === 'none_go_transfer'
  const completed = levelIds.filter(id => {
    const { transferOutcome } = session[id]
    return transferOutcome === 'post_lab_first_try' || transferOutcome === 'solved_after_retry'
  })
  const remediation = levelIds.filter(id =>
    session[id].transferAttempts > 0 && !(id === 'level1' && direct) && !isBaselineCorrect(id, session[id]))
  const firstTry = remediation.filter(id => session[id].transferOutcome === 'post_lab_first_try')
  const aligned = level1.counterexampleAlignedWithRule
  const alignment = aligned === null ? labels.unavailable : aligned ? labels.aligned : labels.notAligned
  const metrics = [
    { label: labels.completed, value: `${completed.length} / 3`, Icon: CheckCircle2 },
    { label: labels.alignment, value: alignment, Icon: GitCompareArrows },
    { label: labels.firstTry, value: remediation.length ? `${firstTry.length} / ${remediation.length}` : labels.unavailable, Icon: BookOpenCheck },
  ]
  const rightAnswerWrongRule = level1.counterexamplePrediction !== null &&
    level1.initialAnswer === '2' && level1.routeClassification === 'consistent_misconception'
  return (
    <>
      {sample && (
        <p className="sample-note mb-4 rounded-lg bg-indigo-50 p-3 text-sm font-medium text-indigo-900">
          {labels.sample}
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
            const level = getLevel(id, locale)
            const record = session[id]
            const skippedLab = id === 'level1' && direct
            const firstPass = record.transferOutcome === 'post_lab_first_try'
            const neutralBadge = skippedLab ? labels.directFirstTry : isBaselineCorrect(id, record) ? labels.baseline : null
            const reason = record.reasonId === 'other' ? record.otherReasonText
              : level.reasons.find(item => item.id === record.reasonId)?.label
            const confidence = confidences.find(item => item.id === record.confidence)?.label
            return (
              <tr key={id}>
                <th scope="row">
                  <span className="text-indigo-700">{zh ? `第 ${index + 1} 关` : `Level ${index + 1}`}</span>
                  <strong className="block text-sm text-slate-900">{level.title}</strong>
                  <span className="mt-1 block text-xs text-slate-500">{level.badge}</span>
                </th>
                <td data-label={columns[1]}>
                  <strong>{record.initialAnswer === null ? labels.transfer.not_started : optionLabel(record.initialAnswer, locale)}</strong>
                  {reason && <p className="my-1">{reason}</p>}
                  {confidence && <span className="text-slate-500">{confidence}</span>}
                  {id === 'level1' && (
                    <>
                      {rightAnswerWrongRule && <p className="flag">{labels.wrongRule}</p>}
                      {level1.mismatchClarified && <p className="flag">{labels.kept}</p>}
                      {level1.routeClassification === 'mismatch' && !level1.mismatchClarified && <p className="flag">{labels.pending}</p>}
                      {skippedLab && <p className="mt-1 text-xs">{labels.skipped}</p>}
                    </>
                  )}
                </td>
                <td data-label={columns[2]}>
                  <strong>{id === 'level1' ? alignment : labels.unavailable}</strong>
                  {id === 'level1' && level1.counterexamplePrediction !== null && level1.counterexampleId && level1.counterexampleId !== 'none_go_transfer' && (
                    <p className="mt-1">
                      {labels.predicted} <code className="whitespace-nowrap">
                        {examples[level1.counterexampleId].expression}
                        {' = '}{level1.counterexamplePrediction}
                      </code>
                    </p>
                  )}
                </td>
                <td data-label={columns[3]}>
                  {firstPass && neutralBadge
                    ? <strong className="inline-block rounded-md bg-slate-100 px-2 py-1 text-xs text-slate-700">{neutralBadge}</strong>
                    : <strong className={firstPass ? 'text-emerald-700' : ''}>{labels.transfer[record.transferOutcome]}</strong>}
                  {record.transferAttempts > 0 && (
                    <p className="mt-1 text-slate-500">
                      {zh ? `尝试 ${record.transferAttempts} 次` : `${record.transferAttempts} ${record.transferAttempts === 1 ? 'attempt' : 'attempts'}`}
                    </p>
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
          <p>{labels.alignmentNote}</p>
          <p className="mt-1">{labels.firstTryNote}</p>
          <p className="mt-1">{labels.transferNote}</p>
        </div>
      </div>
    </>
  )
}
