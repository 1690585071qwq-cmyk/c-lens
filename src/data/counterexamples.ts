import type { DivisionCounterexampleId } from '../types/diagnostic'

export type ExampleId = Exclude<DivisionCounterexampleId, 'none_go_transfer'>

const transferNote = 'C truncates any int / int quotient toward zero—even for negative numbers.'
const transferNoteZh = '在 C 中，int / int 的商向零截断，负数也一样。'

export const examples = {
  eight_div_three: {
    expression: '8 / 3',
    choices: ['3', '2'],
    left: ['Rounding to nearest', '8 / 3 → 3'],
    right: ['C · int / int → int', '8 / 3 = 2'],
    explanation: `The quotient is about 2.67, so rounding to the nearest integer gives 3. ${transferNote}`,
    zh: {
      leftLabel: '取最接近的整数',
      rightLabel: 'C 的结果 · int / int → int',
      explanation: `8 除以 3 的商约为 2.67，取最接近的整数就得到 3。${transferNoteZh}`,
    },
  },
  neg_seven_div_three: {
    expression: '-7 / 3',
    choices: ['-3', '-2'],
    left: ['Floor', '-7 / 3 → -3'],
    right: ['C · int / int → int', '-7 / 3 = -2'],
    explanation: 'In arithmetic, -7 / 3 ≈ -2.33. Floor moves left to -3. C truncates toward zero, so the result moves right to -2.',
    zh: {
      leftLabel: '向下取整',
      rightLabel: 'C 的结果 · int / int → int',
      explanation: '在数学上，-7 / 3 ≈ -2.33。向下取整会在数轴上向左移到 -3。C 向零截断，所以向右移到 -2。',
    },
  },
  ceil_pair: {
    expression: '8 / 3',
    choices: ['3', '2'],
    left: ['C · int / int → int', '7 / 3 = 2'],
    right: ['C · int / int → int', '8 / 3 = 2'],
    explanation: `Rounding up would give 3 in both cases. ${transferNote}`,
    zh: {
      leftLabel: 'C 的结果 · int / int → int',
      rightLabel: 'C 的结果 · int / int → int',
      explanation: `如果向上取整，这两个式子的结果都会是 3。${transferNoteZh}`,
    },
  },
  int_vs_float_pair: {
    expression: '7 / 2',
    choices: ['3', '3.5'],
    left: ['Comparison · double / int → double', '7.0 / 2 = 3.5'],
    right: ['C result · int / int → int', '7 / 2 = 3'],
    explanation: `With two int operands, C drops the fractional part. With 7.0, C converts 2 to double before dividing. ${transferNote}`,
    zh: {
      leftLabel: '对照 · double / int → double',
      rightLabel: 'C 的结果 · int / int → int',
      explanation: `两个操作数都是 int 时，C 会舍去商的小数部分。改用 7.0 后，C 会先把 2 转换为 double，再做除法。${transferNoteZh}`,
    },
  },
}
