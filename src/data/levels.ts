import type { Confidence, DivisionReasonId, LevelId } from '../types/diagnostic'

export interface Choice<T extends string = string> {
  id: T
  label: string
}

const other = { id: 'other', label: 'Other (write how you did it)...' } as const

export const divisionReasons: Choice<DivisionReasonId>[] = [
  { id: 'truncate', label: 'I dropped the part after the decimal point.' },
  { id: 'round', label: 'I rounded to the nearest whole number.' },
  { id: 'floor', label: 'I moved down to the next lower whole number.' },
  { id: 'ceil', label: 'I moved up to the next higher whole number.' },
  { id: 'decimal', label: 'I kept the part after the decimal point.' },
  other,
]

export const confidences: Choice<Confidence>[] = [
  { id: 'guessing', label: 'Guessing' },
  { id: 'somewhat_sure', label: 'Somewhat sure' },
  { id: 'certain', label: 'Certain' },
]

export interface Question {
  prompt: string
  code: string
  options: string[]
}

export interface Level {
  title: string
  badge: 'Adaptive Diagnostic' | 'Interactive Counterexample Lab'
  initial: Question
  reasons: Choice[]
  transfer: Question & { correct: string; feedback: string; hint: string }
}

export const levelIds: LevelId[] = ['level1', 'level2', 'level3']

export const levels: Record<LevelId, Level> = {
  level1: {
    title: 'Integer Division',
    badge: 'Adaptive Diagnostic',
    initial: {
      prompt: 'What is the value of 7 / 3 in C?',
      code: '7 / 3',
      options: ['2', '2.33', '3'],
    },
    reasons: divisionReasons,
    transfer: {
      prompt: 'What is the value of delta / steps?',
      code: 'int delta = -19;\nint steps = 5;\n// What is the value of: delta / steps',
      options: ['-3', '-4', '-3.8', '3'],
      correct: '-3',
      hint: 'Check the operand types and which whole number is closer to zero.',
      feedback: 'Both operands are int. C drops the fractional part toward zero, so the quotient −3.8 becomes −3.',
    },
  },
  level2: {
    title: 'Assignment vs. Equality',
    badge: 'Interactive Counterexample Lab',
    initial: {
      prompt: 'What prints, and what is the final value of a?',
      code: 'int a = 1;\nif (a = 5) {\n    printf("Match");\n} else {\n    printf("No match");\n}',
      options: ['Match, a = 5', 'No match, a = 1', 'Match, a = 1', 'Compiler error'],
    },
    reasons: [
      { id: 'store', label: 'I put 5 into a and tested the new value.' },
      { id: 'compare', label: 'I checked whether a was already 5.' },
      { id: 'test_only', label: 'I tested 5 without changing a.' },
      { id: 'invalid', label: 'I thought C would reject a single = here.' },
      other,
    ],
    transfer: {
      prompt: 'Which branch runs, and what is the final value of x?',
      code: 'int x = 10;\nif (x = -2) {\n    /* if branch */\n} else {\n    /* else branch */\n}',
      options: ['else branch, x = 10', 'if branch, x = -2', 'else branch, x = -2', 'if branch, x = 10'],
      correct: 'if branch, x = -2',
      hint: 'Trace what a single = stores, then check whether the condition is zero.',
      feedback: 'The assignment stores −2 in x. Its value is non-zero, so the if branch runs.',
    },
  },
  level3: {
    title: 'Array Bounds & UB',
    badge: 'Interactive Counterexample Lab',
    initial: {
      prompt: 'What happens when this write runs?',
      code: 'int arr[5] = {10, 20, 30, 40, 50};\narr[5] = 99;',
      options: [
        'Undefined Behavior — out-of-bounds write with no C guarantee',
        'Updates 50 to 99',
        'Expands array to 6 elements',
        'Throws a safe runtime exception',
      ],
    },
    reasons: [
      { id: 'one_based', label: 'I counted the first element as 1.' },
      { id: 'grow', label: 'I expected a new slot to be added.' },
      { id: 'outside', label: 'I counted from 0 and ran out of slots.' },
      { id: 'checked', label: 'I expected C to stop the write safely.' },
      other,
    ],
    transfer: {
      prompt: 'Where is the bug in this loop?',
      code: 'int scores[4] = {80, 85, 90, 95};\nfor (int i = 0; i <= 4; i++) {\n    scores[i] += 5;\n}',
      options: [
        'The loop should start at i = 1',
        'There is no bug because scores has four elements',
        'i <= 4 writes out-of-bounds at scores[4]; must be i < 4',
        'The loop should stop at i < 3',
      ],
      correct: 'i <= 4 writes out-of-bounds at scores[4]; must be i < 4',
      hint: 'List the valid indices, then check the final iteration of the loop.',
      feedback: 'Four elements have indices 0 through 3. Using i < 4 keeps every write inside the array.',
    },
  },
}
