import { confidences, divisionReasons, levelIds, levels } from '../data/levels'
import { examples } from '../data/counterexamples'
import { checkCounterexampleAlignment, evaluateLevel1 } from '../engine/divisionDiagnosis'
import {
  createWorkspace, hasCompletedLab, isLabState, scoreTransfer, type Stage, type Workspace,
} from '../engine/workspace'
import type { DivisionRecord, LevelId, LevelRecord, Locale, SessionRecord } from '../types/diagnostic'

type Mode = SessionRecord['mode']

function storageKey(mode: Mode) {
  return `c-lens:workspace:v1:${mode}`
}

const previousBoundsAnswers = new Map([
  ['Undefined Behavior — out-of-bounds write with no C guarantee', 'Undefined behavior (no guaranteed outcome)'],
  ['Updates 50 to 99', 'Updates the last element (50) to 99'],
  ['Expands array to 6 elements', 'Grows the array to hold 6 elements'],
  ['Throws a safe runtime exception', 'Stops safely with a runtime bounds error'],
])

function pastLab(stage: Stage) {
  return stage === 'transfer' || stage === 'complete'
}

type LegacyWorkspace = Omit<Workspace, 'session'> & {
  labInteracted?: { level2: boolean; level3: boolean }
  session: Omit<SessionRecord, 'schemaVersion' | 'locale' | LevelId> & {
    schemaVersion: '1.0'
    locale?: Locale
    level1: Omit<DivisionRecord, 'transferHistory' | 'initialMismatchSnapshot'>
    level2: Omit<LevelRecord, 'transferHistory'>
    level3: Omit<LevelRecord, 'transferHistory'>
  }
}

function migrateLegacyWorkspace(saved: LegacyWorkspace): Workspace | null {
  const { active, stages, reasonOrder, session, labInteracted } = saved
  if (labInteracted !== undefined) {
    for (const id of ['level2', 'level3'] as const) {
      const flag = labInteracted?.[id]
      if (typeof flag !== 'boolean' || (stages[id] !== 'lab' && flag !== pastLab(stages[id]))) return null
    }
  } else {
    // The earliest snapshots used different answers and left failed attempts as not_started.
    const answer = session.level3.initialAnswer
    if (answer) session.level3.initialAnswer = previousBoundsAnswers.get(answer) ?? answer
    for (const id of levelIds) {
      const record = session[id]
      if (stages[id] === 'transfer' && record.transferAttempts > 0 && record.transferOutcome === 'not_started') {
        record.transferOutcome = 'attempted_unsolved'
      }
      record.explanationText = record.explanationText.trim()
    }
  }

  // Preserve progress without inferring selections or visits that 1.0 never recorded.
  return {
    active, stages, reasonOrder,
    session: {
      ...session,
      schemaVersion: '1.1',
      locale: session.locale === undefined ? 'en' : session.locale,
      level1: { ...session.level1, transferHistory: [], initialMismatchSnapshot: null },
      level2: { ...session.level2, transferHistory: [], labVisitedStates: [] },
      level3: { ...session.level3, transferHistory: [], labVisitedStates: [] },
    },
  }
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
  // Migrated sessions can have earlier attempts with no saved selections.
  const history = record.transferHistory
  if (!Array.isArray(history) || history.length > transferAttempts) return false
  if (!history.every((answer, i) =>
    typeof answer === 'string' && scoreTransfer(id, answer) === (stage === 'complete' && i === history.length - 1),
  )) return false
  if (stage === 'complete') {
    return transferAttempts > 0 && transferOutcome === (transferAttempts === 1 ? 'post_lab_first_try' : 'solved_after_retry')
  }
  if (transferAttempts === 0) return transferOutcome === 'not_started'
  return stage === 'transfer' && transferOutcome === 'attempted_unsolved'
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

function validSnapshot(snapshot: DivisionRecord['initialMismatchSnapshot']): boolean {
  if (snapshot === null) return true
  if (!snapshot || !levels.level1.initial.options.includes(snapshot.answer) ||
    !divisionReasons.some(r => r.id === snapshot.reasonId) || !confidences.some(c => c.id === snapshot.confidence)) {
    return false
  }
  const route = evaluateLevel1(snapshot.answer, snapshot.reasonId, snapshot.confidence)
  return route.classification === 'mismatch' && route.expectedValueByRule === snapshot.expectedValueByRule
}

function validVisits(id: 'level2' | 'level3', stage: Stage, visits: string[]): boolean {
  if (!Array.isArray(visits) || !visits.every(visit => typeof visit === 'string' && isLabState(id, visit))) return false
  // Empty visits can also mean that a learner reached transfer before 1.1.
  return visits.length === 0 || stage === 'lab' || (pastLab(stage) && hasCompletedLab(id, visits))
}

function validWorkspace(state: Workspace, mode: Mode): boolean {
  const { session, active, stages, reasonOrder } = state
  return session?.schemaVersion === '1.1' && session.mode === mode &&
    (session.locale === 'en' || session.locale === 'zh') &&
    typeof session.startedAt === 'string' && Number.isFinite(Date.parse(session.startedAt)) &&
    levelIds.includes(active) && Array.isArray(reasonOrder) && reasonOrder.length === divisionReasons.length &&
    reasonOrder.at(-1) === 'other' && divisionReasons.every(reason => reasonOrder.includes(reason.id)) &&
    levelIds.every(id => validLevel(id, session[id], stages?.[id])) &&
    validVisits('level2', stages.level2, session.level2.labVisitedStates) &&
    validVisits('level3', stages.level3, session.level3.labVisitedStates) &&
    validSnapshot(session.level1.initialMismatchSnapshot) &&
    validRoute(session.level1, stages.level1)
}

export function loadWorkspace(mode: Mode, locale?: Locale): Workspace {
  try {
    const raw = localStorage.getItem(storageKey(mode))
    if (raw) {
      const parsed = JSON.parse(raw)
      const saved = parsed?.session?.schemaVersion === '1.0' ? migrateLegacyWorkspace(parsed) : parsed
      if (saved && validWorkspace(saved, mode)) {
        if (locale !== undefined) saved.session.locale = locale
        return saved
      }
    }
  } catch {
    // Storage may be inaccessible or contain a partial write. A fresh session can still run in memory.
  }
  return createWorkspace(mode, locale)
}

export function clearWorkspace(mode: Mode): boolean {
  try {
    localStorage.removeItem(storageKey(mode))
    return true
  } catch {
    return false
  }
}

export function saveWorkspace(state: Workspace): boolean {
  try {
    const snapshot = JSON.stringify(state, (key, value) =>
      key === 'explanationText' && typeof value === 'string' ? value.trim() : value,
    )
    localStorage.setItem(storageKey(state.session.mode), snapshot)
    return true
  } catch {
    return false
  }
}

export function createSampleStudentSession(locale: Locale = 'en'): SessionRecord {
  return {
    schemaVersion: '1.1',
    mode: 'default',
    locale,
    startedAt: new Date().toISOString(),
    level1: {
      initialAnswer: '2',
      reasonId: 'round',
      otherReasonText: '',
      confidence: 'certain',
      routeClassification: 'consistent_misconception',
      mismatchClarified: false,
      initialMismatchSnapshot: null,
      counterexampleId: 'eight_div_three',
      counterexamplePrediction: '3',
      counterexampleAlignedWithRule: true,
      transferAttempts: 1,
      transferHistory: ['2 | -4'],
      transferOutcome: 'post_lab_first_try',
      explanationText: locale === 'zh'
        ? '两题的操作数都是 int，商向零截断，所以 2.8 变成 2，-4.25 变成 -4。'
        : 'Both divisions use int operands, so C truncates toward zero and gives 2 for 2.8 and -4 for -4.25.',
    },
    level2: {
      initialAnswer: 'No match, a = 1',
      reasonId: 'compare',
      otherReasonText: '',
      confidence: 'somewhat_sure',
      labVisitedStates: ['equal5', 'assign0'],
      transferAttempts: 2,
      transferHistory: ['else branch, x = 10', levels.level2.transfer.correct],
      transferOutcome: 'solved_after_retry',
      explanationText: locale === 'zh'
        ? '赋值把 -2 存入 x，赋值表达式的值非零，所以会执行 if 分支。'
        : 'The assignment stores -2 in x, and any non-zero value takes the if branch.',
    },
    level3: {
      initialAnswer: 'Updates the last element (50) to 99',
      reasonId: 'one_based',
      otherReasonText: '',
      confidence: 'guessing',
      labVisitedStates: ['arr[2]', 'arr[5]'],
      transferAttempts: 1,
      transferHistory: [levels.level3.transfer.correct],
      transferOutcome: 'post_lab_first_try',
      explanationText: locale === 'zh'
        ? '四个元素的下标是 0 到 3，所以当 i 等于 4 时就不能再执行循环体了。'
        : 'Four elements have indices 0 to 3, so the loop must stop before i reaches 4.',
    },
  }
}
