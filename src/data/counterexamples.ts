import type { DivisionCounterexampleId } from '../types/diagnostic'

export type ExampleId = Exclude<DivisionCounterexampleId, 'none_go_transfer'>

const transferNote = 'C truncates any int / int quotient toward zero—even for negative numbers.'

export const examples = {
  eight_div_three: {
    expression: '8 / 3',
    choices: ['3', '2'],
    left: ['Rounding to nearest', '8 / 3 → 3'],
    right: ['C · int / int → int', '8 / 3 = 2'],
    explanation: `The quotient is about 2.67, so rounding to the nearest integer gives 3. ${transferNote}`,
  },
  neg_seven_div_three: {
    expression: '-7 / 3',
    choices: ['-3', '-2'],
    left: ['Floor', '-7 / 3 → -3'],
    right: ['C · int / int → int', '-7 / 3 = -2'],
    explanation: 'In arithmetic, -7 / 3 ≈ -2.33. Floor moves left to -3. C truncates toward zero, so the result moves right to -2.',
  },
  ceil_pair: {
    expression: '8 / 3',
    choices: ['3', '2'],
    left: ['C · int / int → int', '7 / 3 = 2'],
    right: ['C · int / int → int', '8 / 3 = 2'],
    explanation: `Rounding up would give 3 in both cases. ${transferNote}`,
  },
  int_vs_float_pair: {
    expression: '7 / 2',
    choices: ['3', '3.5'],
    left: ['Comparison · double / int → double', '7.0 / 2 = 3.5'],
    right: ['C result · int / int → int', '7 / 2 = 3'],
    explanation: `With two int operands, C drops the fractional part. With 7.0, C converts 2 to double before dividing. ${transferNote}`,
  },
}
