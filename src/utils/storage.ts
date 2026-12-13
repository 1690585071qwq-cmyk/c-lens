import { confidences, divisionReasons, levelIds, levels } from '../data/levels'
import { examples } from '../data/counterexamples'
import { checkCounterexampleAlignment, evaluateLevel1 } from '../engine/divisionDiagnosis'
import { createWorkspace, type Stage, type Workspace } from '../engine/workspace'
import type { DivisionRecord, LevelId, LevelRecord, SessionRecord } from '../types/diagnostic'

type Mode = SessionRecord['mode']

function storageKey(mode: Mode) {
  return `c-lens:workspace:v1:${mode}`
}

function validLevel(id: LevelId, record: LevelRecord, stage: Stage): boolean {
  if (!record || typeof record.otherReasonText !== 'string' || typeof record.explanationText !== 'string') return false
  if (!['predict', 'reason', 'mismatch', 'lab', 'transfer', 'complete'].includes(stage)) return false
  if (stage === 'mismatch' && id !== 'level1') return false
  const { initialAnswer, reasonId, confidence, transferAttempts, transferOutcome } = record
  if (stage === 'predict' ? initialAnswer !== null : !initialAnswer || !levels[id].initial.options.includes(initialAnswer)) {
    return false
  }
  if (stage === 'predict' || stage === 'reason') {
    if (reasonId !== null || confidence !== null) return false
  } else if (!levels[id].reasons.some(r => r.id === reasonId) || !confidences.some(c => c.id === confidence)) {
    return false
  }
  if (!Number.isSafeInteger(transferAttempts) || transferAttempts < 0) return false
  if (stage === 'complete') {
    return transferAttempts > 0 && transferOutcome === (transferAttempts === 1 ? 'post_lab_first_try' : 'solved_after_retry')
  }
  return transferOutcome === 'not_started' && (stage === 'transfer' || transferAttempts === 0)
}

// Recompute the route so a stale or inconsistent snapshot cannot reveal the wrong example.
function validRoute(record: DivisionRecord, stage: Stage): boolean {
  const { initialAnswer, reasonId, confidence, counterexampleId, counterexamplePrediction: prediction } = record
  const route = initialAnswer && reasonId && confidence ? evaluateLevel1(initialAnswer, reasonId, confidence) : null
  if (record.routeClassification !== (route?.classification ?? null)) return false
  if (counterexampleId !== (route?.targetCounterexample ?? null)) return false
  const mismatch = route?.classification === 'mismatch'
  if (stage === 'mismatch' && !mismatch) return false
  if (record.mismatchClarified !== (mismatch && stage !== 'mismatch')) return false

  const skipped = counterexampleId === 'none_go_transfer'
  if (skipped && stage === 'lab') return false
  if (prediction === null) {
    return record.counterexampleAlignedWithRule === null && (skipped || (stage !== 'transfer' && stage !== 'complete'))
  }
  if (!route || !counterexampleId || skipped || stage === 'mismatch') return false
  return examples[counterexampleId].choices.includes(prediction) &&
    record.counterexampleAlignedWithRule === checkCounterexampleAlignment(route.predictedCounterexampleAnswer, prediction)
}

function validWorkspace(state: Workspace, mode: Mode): boolean {
  const { session, active, stages, reasonOrder } = state
  return session?.schemaVersion === '1.0' && session.mode === mode &&
    typeof session.startedAt === 'string' && Number.isFinite(Date.parse(session.startedAt)) &&
    levelIds.includes(active) && Array.isArray(reasonOrder) && reasonOrder.length === divisionReasons.length &&
    reasonOrder.at(-1) === 'other' && divisionReasons.every(reason => reasonOrder.includes(reason.id)) &&
    levelIds.every(id => validLevel(id, session[id], stages?.[id])) &&
    validRoute(session.level1, stages.level1)
}

export function loadWorkspace(mode: Mode): Workspace {
  try {
    const raw = localStorage.getItem(storageKey(mode))
    if (raw) {
      const saved = JSON.parse(raw)
      if (saved && validWorkspace(saved, mode)) return saved
    }
  } catch {
    // Storage may be inaccessible or contain a partial write. A fresh session can still run in memory.
  }
  return createWorkspace(mode)
}

export function saveWorkspace(state: Workspace): boolean {
  try {
    localStorage.setItem(storageKey(state.session.mode), JSON.stringify(state))
    return true
  } catch {
    return false
  }
}

export function createSampleStudentSession(): SessionRecord {
  return {
    schemaVersion: '1.0',
    mode: 'default',
    startedAt: new Date().toISOString(),
    level1: {
      initialAnswer: '2',
      reasonId: 'round',
      otherReasonText: '',
      confidence: 'certain',
      routeClassification: 'consistent_misconception',
      mismatchClarified: false,
      counterexampleId: 'eight_div_three',
      counterexamplePrediction: '3',
      counterexampleAlignedWithRule: true,
      transferAttempts: 1,
      transferOutcome: 'post_lab_first_try',
      explanationText: 'Both operands are int, so C truncates toward zero and -3.8 becomes -3.',
    },
    level2: {
      initialAnswer: 'No match, a = 1',
      reasonId: 'compare',
      otherReasonText: '',
      confidence: 'somewhat_sure',
      transferAttempts: 2,
      transferOutcome: 'solved_after_retry',
      explanationText: 'The assignment stores -2 in x, and any non-zero value takes the if branch.',
    },
    level3: {
      initialAnswer: 'Updates 50 to 99',
      reasonId: 'one_based',
      otherReasonText: '',
      confidence: 'guessing',
      transferAttempts: 1,
      transferOutcome: 'post_lab_first_try',
      explanationText: 'Four elements have indices 0 to 3, so the loop must stop before i reaches 4.',
    },
  }
}
