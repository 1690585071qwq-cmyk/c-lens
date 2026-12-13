import type { DivisionCounterexampleId } from '../types/diagnostic'

export type ExampleId = Exclude<DivisionCounterexampleId, 'none_go_transfer'>

export const examples = {
  eight_div_three: {
    expression: '8 / 3',
    choices: ['3', '2'],
    left: ['Rounding to nearest', '8 / 3 → 3'],
    right: ['C · int / int → int', '8 / 3 = 2'],
    explanation: 'The quotient is about 2.67. C drops the fractional part even when it exceeds one half.',
  },
  neg_seven_div_three: {
    expression: '-7 / 3',
    choices: ['-3', '-2'],
    left: ['Floor', '-7 / 3 → -3'],
    right: ['C · int / int → int', '-7 / 3 = -2'],
    explanation: 'Floor moves left to -3. C truncates toward zero, so the result moves right to -2.',
  },
  ceil_pair: {
    expression: '8 / 3',
    choices: ['3', '2'],
    left: ['C · int / int → int', '7 / 3 = 2'],
    right: ['C · int / int → int', '8 / 3 = 2'],
    explanation: 'Rounding up would give 3 in both cases. C truncates each quotient toward zero.',
  },
  int_vs_float_pair: {
    expression: '7 / 2',
    choices: ['3', '3.5'],
    left: ['int / int → int', '7 / 2 = 3'],
    right: ['double / int → double', '7.0 / 2 = 3.5'],
    explanation: 'With two integers, C drops the fractional part. With 7.0, C converts 2 to double before dividing.',
  },
}
