import { describe, expect, it } from 'vitest'
import type { DivisionAnswer, DivisionReasonId } from '../types/diagnostic'
import { scoreTransfer } from './workspace'
import {
  checkCounterexampleAlignment,
  evaluateLevel1,
  shuffleDivisionReasons,
} from './divisionDiagnosis'

const answers: DivisionAnswer[] = ['2', '2.33', '3']
const rules: Exclude<DivisionReasonId, 'other'>[] = [
  'truncate', 'round', 'floor', 'ceil', 'decimal',
]

describe('paired transfer truth table', () => {
  const applyRule = {
    truncate: Math.trunc,
    round: Math.round,
    floor: Math.floor,
    ceil: Math.ceil,
    decimal: (quotient: number) => quotient,
  }

  it.each([
    ['truncate', '2', '-4'],
    ['round', '3', '-4'],
    ['floor', '2', '-5'],
    ['ceil', '3', '-4'],
    ['decimal', '2.8', '-4.25'],
  ] as const)('tests %s consistently on 14 / 5 and -17 / 4', (rule, positive, negative) => {
    const predicted = [14 / 5, -17 / 4].map(value => String(applyRule[rule](value)))
    expect(predicted).toEqual([positive, negative])
    expect(scoreTransfer('level1', predicted.join(' | '))).toBe(rule === 'truncate')
  })
})

describe('evaluateLevel1', () => {
  for (const confidence of ['somewhat_sure', 'certain'] as const) {
    describe(confidence, () => {
      it.each([
        ['2', 'truncate', 'consistent_correct_rule', 'none_go_transfer', null],
        ['2', 'round', 'consistent_misconception', 'eight_div_three', '3'],
        ['2', 'floor', 'consistent_misconception', 'neg_seven_div_three', '-3'],
        ['2.33', 'decimal', 'consistent_misconception', 'int_vs_float_pair', '3.5'],
        ['3', 'ceil', 'consistent_misconception', 'ceil_pair', '3'],
      ] as const)('routes %s with %s', (answer, reason, classification, target, prediction) => {
        expect(evaluateLevel1(answer, reason, confidence)).toStrictEqual({
          classification,
          expectedValueByRule: null,
          targetCounterexample: target,
          predictedCounterexampleAnswer: prediction,
        })
      })

      it.each([
        ['2', 'ceil', '3'],
        ['2', 'decimal', '2.33'],
        ['2.33', 'truncate', '2'],
        ['2.33', 'round', '2'],
        ['2.33', 'floor', '2'],
        ['2.33', 'ceil', '3'],
        ['3', 'truncate', '2'],
        ['3', 'round', '2'],
        ['3', 'floor', '2'],
        ['3', 'decimal', '2.33'],
      ] as const)('clarifies %s with %s as a mismatch', (answer, reason, expectedValueByRule) => {
        expect(evaluateLevel1(answer, reason, confidence)).toStrictEqual({
          classification: 'mismatch',
          expectedValueByRule,
          targetCounterexample: 'int_vs_float_pair',
          predictedCounterexampleAnswer: null,
        })
      })
    })
  }

  for (const answer of answers) {
    describe(`answer ${answer}`, () => {
      it.each(['guessing', 'somewhat_sure', 'certain'] as const)(
        'keeps other unclassified even when %s',
        (confidence) => {
          expect(evaluateLevel1(answer, 'other', confidence)).toStrictEqual({
            classification: 'unclassified_other',
            expectedValueByRule: null,
            targetCounterexample: 'int_vs_float_pair',
            predictedCounterexampleAnswer: null,
          })
        },
      )

      it.each(rules)('avoids assigning a rule when guessing with %s', (reason) => {
        expect(evaluateLevel1(answer, reason, 'guessing')).toStrictEqual({
          classification: 'low_confidence_guessing',
          expectedValueByRule: null,
          targetCounterexample: 'int_vs_float_pair',
          predictedCounterexampleAnswer: null,
        })
      })
    })
  }
})

describe('shuffleDivisionReasons', () => {
  const ids: DivisionReasonId[] = ['other', ...rules]
  const items = ids.map((id, index) => ({ id, label: `Choice ${index}` }))

  it.each([0, 0.5, 0.999])('preserves the choices and pins other last with RNG %s', (value) => {
    const result = shuffleDivisionReasons(items, () => value)
    expect(result).toHaveLength(items.length)
    expect(result).toEqual(expect.arrayContaining(items))
    expect(result.at(-1)?.id).toBe('other')
    expect(items.map(({ id }) => id)).toEqual(ids)
  })

  it('varies the order of the regular choices with the supplied RNG', () => {
    expect(shuffleDivisionReasons(items, () => 0))
      .not.toEqual(shuffleDivisionReasons(items, () => 0.999))
  })
})

describe('checkCounterexampleAlignment', () => {
  it.each([
    ['3', '3', true],
    ['-3', '-2', false],
    ['3.5', '3.50', false],
    [null, '3', null],
  ] as const)('compares the rule prediction %s with %s', (expected, actual, result) => {
    expect(checkCounterexampleAlignment(expected, actual)).toBe(result)
  })
})
