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

type TransferQuestion = Question & { correct: string }

export interface Level {
  title: string
  badge: 'Adaptive Diagnostic' | 'Interactive Counterexample Lab'
  initial: Question
  reasons: Choice[]
  transfer: TransferQuestion & { feedback: string; hint: string }
}

export const levelIds: LevelId[] = ['level1', 'level2', 'level3']

// Each sign rules out a different alternative to truncation. Keep both sets in numeric order.
export const pairedTransfer: [TransferQuestion, TransferQuestion] = [
  {
    prompt: 'What is a / b?',
    code: 'int a = 14, b = 5;',
    options: ['2', '2.8', '3'],
    correct: '2',
  },
  {
    prompt: 'What is delta / steps?',
    code: 'int delta = -17, steps = 4;',
    options: ['-5', '-4.25', '-4', '4'],
    correct: '-4',
  },
]

const boundsTransferAnswer = 'Reads and writes out of bounds at scores[4]. Stopping before 4 avoids it.'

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
      ...pairedTransfer[0],
      hint: 'Check both pairs of operand types. Which integer lies toward zero for each quotient?',
      feedback: 'Both expressions divide two int values. C truncates toward zero, so 2.8 becomes 2 and −4.25 becomes −4.',
    },
  },
  level2: {
    title: 'Assignment vs. Equality',
    badge: 'Interactive Counterexample Lab',
    initial: {
      prompt: 'What prints, and what is the final value of a?',
      code: 'int a = 1;\nif (a = 5) {\n    printf("Match");\n} else {\n    printf("No match");\n}',
      options: ['No match, a = 1', 'Match, a = 5', 'Match, a = 1', 'Compiler error'],
    },
    reasons: [
      { id: 'compare', label: 'I checked whether a was already 5.' },
      { id: 'test_only', label: 'I tested 5 without changing a.' },
      { id: 'store', label: 'I put 5 into a and tested the new value.' },
      { id: 'invalid', label: 'I thought C would reject a single = here.' },
      other,
    ],
    transfer: {
      prompt: 'Which branch runs, and what is the final value of x?',
      code: 'int x = 10;\nif (x = -2) {\n    /* if branch */\n} else {\n    /* else branch */\n}',
      options: ['else branch, x = 10', 'if branch, x = 10', 'else branch, x = -2', 'if branch, x = -2'],
      correct: 'if branch, x = -2',
      hint: 'Trace what a single = stores, then check whether the condition is zero.',
      feedback: 'The assignment stores −2 in x. Its value is non-zero, so the if branch runs.',
    },
  },
  level3: {
    title: 'Array Bounds',
    badge: 'Interactive Counterexample Lab',
    initial: {
      prompt: 'What happens when this write runs?',
      code: 'int arr[5] = {10, 20, 30, 40, 50};\narr[5] = 99;',
      options: [
        'Updates the last element (50) to 99',
        'Grows the array to hold 6 elements',
        'Stops safely with a runtime bounds error',
        'Undefined behavior (no guaranteed outcome)',
      ],
    },
    reasons: [
      { id: 'one_based', label: 'I counted the first element as 1.' },
      { id: 'outside', label: 'I counted from 0 and ran out of slots.' },
      { id: 'grow', label: 'I expected a new slot to be added.' },
      { id: 'checked', label: 'I expected C to stop the write safely.' },
      other,
    ],
    transfer: {
      prompt: 'What happens when this loop runs?',
      code: 'int scores[4] = {80, 85, 90, 95};\nfor (int i = 0; i <= 4; i++) {\n    scores[i] += 5;\n}',
      options: [
        'Adds 5 to all four scores safely. The last iteration uses scores[3].',
        'Grows the array at scores[4]. The extra iteration creates a fifth slot.',
        boundsTransferAnswer,
        'Stops safely at scores[4]. C checks the index before each access.',
      ],
      correct: boundsTransferAnswer,
      hint: 'List the valid indices, then check the final iteration of the loop.',
      feedback: 'The valid indices are 0 through 3. At i = 4, += attempts to read and write outside the array, which is undefined behavior. Using i < 4 avoids that iteration.',
    },
  },
}
