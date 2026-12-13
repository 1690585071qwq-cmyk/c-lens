import type {
  Confidence,
  DivisionAnswer,
  DivisionReasonId,
  DivisionRouteResult,
} from '../types/diagnostic'

type KnownRule = Exclude<DivisionReasonId, 'other'>
type Rule = Pick<DivisionRouteResult, 'targetCounterexample' | 'predictedCounterexampleAnswer'> & {
  value: DivisionAnswer
}

const rules: Record<KnownRule, Rule> = {
  truncate: { value: '2', targetCounterexample: 'none_go_transfer', predictedCounterexampleAnswer: null },
  round: { value: '2', targetCounterexample: 'eight_div_three', predictedCounterexampleAnswer: '3' },
  floor: { value: '2', targetCounterexample: 'neg_seven_div_three', predictedCounterexampleAnswer: '-3' },
  ceil: { value: '3', targetCounterexample: 'ceil_pair', predictedCounterexampleAnswer: '3' },
  decimal: { value: '2.33', targetCounterexample: 'int_vs_float_pair', predictedCounterexampleAnswer: '3.5' },
}

export function evaluateLevel1(
  answer: DivisionAnswer,
  reasonId: DivisionReasonId,
  confidence: Confidence,
): DivisionRouteResult {
  if (reasonId === 'other' || confidence === 'guessing') {
    return {
      classification: reasonId === 'other' ? 'unclassified_other' : 'low_confidence_guessing',
      expectedValueByRule: null,
      targetCounterexample: 'int_vs_float_pair',
      predictedCounterexampleAnswer: null,
    }
  }

  const { value, targetCounterexample, predictedCounterexampleAnswer } = rules[reasonId]
  if (answer !== value) {
    return {
      classification: 'mismatch',
      expectedValueByRule: value,
      targetCounterexample: 'int_vs_float_pair',
      predictedCounterexampleAnswer: null,
    }
  }

  return {
    classification: reasonId === 'truncate' ? 'consistent_correct_rule' : 'consistent_misconception',
    expectedValueByRule: null,
    targetCounterexample,
    predictedCounterexampleAnswer,
  }
}

export function shuffleDivisionReasons<T extends { id: DivisionReasonId }>(
  items: T[],
  rng: () => number = Math.random,
): T[] {
  const shuffled = items.filter(item => item.id !== 'other')
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    const temp = shuffled[i]
    shuffled[i] = shuffled[j]
    shuffled[j] = temp
  }
  return shuffled.concat(items.filter(item => item.id === 'other'))
}

export function checkCounterexampleAlignment(
  predictedCounterexampleAnswer: string | null,
  userPrediction: string,
): boolean | null {
  return predictedCounterexampleAnswer === null ? null : userPrediction === predictedCounterexampleAnswer
}
