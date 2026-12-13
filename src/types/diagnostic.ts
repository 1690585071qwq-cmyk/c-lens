export type Locale = 'en' | 'zh'
export type DivisionAnswer = '2' | '2.33' | '3'
export type Confidence = 'guessing' | 'somewhat_sure' | 'certain'
export type DivisionReasonId = 'truncate' | 'round' | 'floor' | 'ceil' | 'decimal' | 'other'
export type DivisionClassification =
  | 'consistent_correct_rule'
  | 'consistent_misconception'
  | 'mismatch'
  | 'unclassified_other'
  | 'low_confidence_guessing'

export type DivisionCounterexampleId =
  | 'none_go_transfer'
  | 'eight_div_three'
  | 'neg_seven_div_three'
  | 'ceil_pair'
  | 'int_vs_float_pair'

export interface DivisionRouteResult {
  classification: DivisionClassification
  expectedValueByRule: DivisionAnswer | null
  targetCounterexample: DivisionCounterexampleId
  predictedCounterexampleAnswer: string | null
}

export type LevelId = 'level1' | 'level2' | 'level3'
export type TransferOutcome = 'not_started' | 'attempted_unsolved' | 'post_lab_first_try' | 'solved_after_retry'

export interface LevelRecord<Answer extends string = string, Reason extends string = string> {
  initialAnswer: Answer | null
  reasonId: Reason | null
  otherReasonText: string
  confidence: Confidence | null
  transferAttempts: number
  transferHistory: string[]
  transferOutcome: TransferOutcome
  explanationText: string
}

export interface DivisionRecord extends LevelRecord<DivisionAnswer, DivisionReasonId> {
  routeClassification: DivisionClassification | null
  mismatchClarified: boolean
  initialMismatchSnapshot: {
    answer: DivisionAnswer
    reasonId: DivisionReasonId
    confidence: Confidence
    expectedValueByRule: DivisionAnswer
  } | null
  counterexampleId: DivisionCounterexampleId | null
  counterexamplePrediction: string | null
  counterexampleAlignedWithRule: boolean | null
}

export interface LabRecord extends LevelRecord {
  labVisitedStates: string[]
}

export interface SessionRecord {
  schemaVersion: '1.1'
  mode: 'default' | 'pilot'
  locale: Locale
  startedAt: string
  level1: DivisionRecord
  level2: LabRecord
  level3: LabRecord
}
