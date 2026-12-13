import { divisionReasons } from '../data/levels'
import type {
  Confidence, DivisionReasonId, DivisionRecord, LevelId, LevelRecord, Locale, SessionRecord,
} from '../types/diagnostic'
import { checkCounterexampleAlignment, evaluateLevel1, shuffleDivisionReasons } from './divisionDiagnosis'

export type Stage = 'predict' | 'reason' | 'mismatch' | 'lab' | 'transfer' | 'complete'

export interface Workspace {
  session: SessionRecord
  active: LevelId
  stages: Record<LevelId, Stage>
  reasonOrder: DivisionReasonId[]
  labInteracted: { level2: boolean; level3: boolean }
}

export type Action =
  | { type: 'locale'; locale: Locale }
  | { type: 'switch'; level: LevelId }
  | { type: 'lock'; answer: string }
  | { type: 'reason'; reasonId: string; otherReasonText: string; confidence: Confidence }
  | { type: 'revise' }
  | { type: 'keep' }
  | { type: 'reveal'; answer: string }
  | { type: 'interact' }
  | { type: 'transfer' }
  | { type: 'explain'; text: string }
  | { type: 'attempt'; correct: boolean }

function emptyLevel() {
  return {
    initialAnswer: null,
    reasonId: null,
    otherReasonText: '',
    confidence: null,
    transferAttempts: 0,
    transferOutcome: 'not_started',
    explanationText: '',
  } satisfies LevelRecord
}

function emptyDivision(): DivisionRecord {
  return {
    ...emptyLevel(),
    routeClassification: null,
    mismatchClarified: false,
    counterexampleId: null,
    counterexamplePrediction: null,
    counterexampleAlignedWithRule: null,
  }
}

export function createWorkspace(mode: SessionRecord['mode'], locale: Locale = 'en'): Workspace {
  return {
    active: 'level1',
    stages: { level1: 'predict', level2: 'predict', level3: 'predict' },
    reasonOrder: shuffleDivisionReasons(divisionReasons).map(reason => reason.id),
    labInteracted: { level2: false, level3: false },
    session: {
      schemaVersion: '1.0',
      mode,
      locale,
      startedAt: new Date().toISOString(),
      level1: emptyDivision(),
      level2: emptyLevel(),
      level3: emptyLevel(),
    },
  }
}

export function reduceWorkspace(state: Workspace, action: Action): Workspace {
  const { active } = state
  if (action.type === 'locale') {
    if (state.session.locale === action.locale) return state
    return { ...state, session: { ...state.session, locale: action.locale } }
  }
  if (action.type === 'switch') return action.level === active ? state : { ...state, active: action.level }

  let stage = state.stages[active]
  if (action.type === 'interact') {
    if (active === 'level1' || stage !== 'lab' || state.labInteracted[active]) return state
    return { ...state, labInteracted: { ...state.labInteracted, [active]: true } }
  }

  // Copy only the active record. The other two levels keep their progress and identity.
  const session = { ...state.session, [active]: { ...state.session[active] } }
  const current = session[active]
  const division = session.level1

  switch (action.type) {
    case 'lock':
      if (stage !== 'predict') return state
      current.initialAnswer = action.answer
      stage = 'reason'
      break
    case 'reason': {
      if (stage !== 'reason') return state
      current.reasonId = action.reasonId
      current.otherReasonText = action.reasonId === 'other' ? action.otherReasonText : ''
      current.confidence = action.confidence
      stage = 'lab'
      if (active === 'level1' && division.initialAnswer && division.reasonId) {
        const route = evaluateLevel1(division.initialAnswer, division.reasonId, action.confidence)
        division.routeClassification = route.classification
        division.counterexampleId = route.targetCounterexample
        if (route.classification === 'mismatch') stage = 'mismatch'
        if (route.targetCounterexample === 'none_go_transfer') stage = 'transfer'
      }
      break
    }
    case 'revise':
      if (active !== 'level1' || stage !== 'mismatch') return state
      session.level1 = emptyDivision()
      stage = 'predict'
      break
    case 'keep':
      if (active !== 'level1' || stage !== 'mismatch') return state
      division.mismatchClarified = true
      stage = 'lab'
      break
    case 'reveal': {
      if (active !== 'level1' || stage !== 'lab' || division.counterexamplePrediction !== null) return state
      const { initialAnswer, reasonId, confidence } = division
      if (!initialAnswer || !reasonId || !confidence) return state
      const route = evaluateLevel1(initialAnswer, reasonId, confidence)
      division.counterexamplePrediction = action.answer
      division.counterexampleAlignedWithRule = checkCounterexampleAlignment(
        route.predictedCounterexampleAnswer,
        action.answer,
      )
      break
    }
    case 'transfer':
      if (stage !== 'lab') return state
      if (active === 'level1' ? division.counterexamplePrediction === null : !state.labInteracted[active]) return state
      stage = 'transfer'
      break
    case 'explain': {
      const text = action.text.trim()
      if (stage !== 'transfer' || current.explanationText === text) return state
      current.explanationText = text
      break
    }
    case 'attempt':
      if (stage !== 'transfer') return state
      current.transferAttempts++
      if (action.correct) {
        current.transferOutcome = current.transferAttempts === 1 ? 'post_lab_first_try' : 'solved_after_retry'
        stage = 'complete'
      } else {
        current.transferOutcome = 'attempted_unsolved'
      }
      break
  }

  return { ...state, session, stages: { ...state.stages, [active]: stage } }
}
