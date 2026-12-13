import { confidences, levels, pairedTransfer, type Choice, type Level } from '../data/levels'
import type { Confidence, DivisionReasonId, LevelId, Locale } from '../types/diagnostic'

// Translate display text and comments only. Keep C tokens and scoring values unchanged.
const zhOptions = new Map([
  ['No match, a = 1', '输出 No match，a = 1'],
  ['Match, a = 5', '输出 Match，a = 5'],
  ['Match, a = 1', '输出 Match，a = 1'],
  ['Compiler error', '编译出错'],
  ['else branch, x = 10', '进入 else 分支，x = 10'],
  ['if branch, x = 10', '进入 if 分支，x = 10'],
  ['else branch, x = -2', '进入 else 分支，x = -2'],
  ['if branch, x = -2', '进入 if 分支，x = -2'],
  ['Updates the last element (50) to 99', '把最后一个元素从 50 改为 99'],
  ['Grows the array to hold 6 elements', '数组扩容，可以容纳 6 个元素'],
  ['Stops safely with a runtime bounds error', '运行时报告越界错误，安全停止'],
  ['Undefined behavior (no guaranteed outcome)', '未定义行为（结果没有保证）'],
  ['Adds 5 to all four scores safely. The last iteration uses scores[3].', '四个分数都安全加 5，最后一次循环访问 scores[3]。'],
  ['Grows the array at scores[4]. The extra iteration creates a fifth slot.', '访问 scores[4] 时数组扩容，多执行一次循环就多一个元素。'],
  ['Reads and writes out of bounds at scores[4]. Stopping before 4 avoids it.', '读写 scores[4] 时越界。在 i 达到 4 前结束循环就能避免越界。'],
  ['Stops safely at scores[4]. C checks the index before each access.', '访问 scores[4] 时安全停止。C 每次访问前都会检查下标。'],
])

export function optionLabel(value: string | null, locale: Locale): string {
  if (value === null) return ''
  return locale === 'zh' ? zhOptions.get(value) ?? value : value
}

function translate<T extends string>(items: Choice<T>[], labels: Record<T, string>): Choice<T>[] {
  return items.map(({ id }) => ({ id, label: labels[id] }))
}

const zhConfidences = translate<Confidence>(confidences, {
  guessing: '猜的', somewhat_sure: '有点把握', certain: '很确定',
})

export function getConfidences(locale: Locale) {
  return locale === 'zh' ? zhConfidences : confidences
}

const zhPairedTransfer: typeof pairedTransfer = [
  { ...pairedTransfer[0], prompt: 'a / b 的值是多少？' },
  { ...pairedTransfer[1], prompt: 'delta / steps 的值是多少？' },
]

export function getPairedTransfer(locale: Locale) {
  return locale === 'zh' ? zhPairedTransfer : pairedTransfer
}

const other = '其他（写下你的想法）…'
const labBadge = '交互式反例实验'
type DisplayLevel = Omit<Level, 'badge'> & { badge: string }

const zhLevels: Record<LevelId, DisplayLevel> = {
  level1: {
    title: '整数除法',
    badge: '自适应诊断',
    initial: { ...levels.level1.initial, prompt: '在 C 语言中，7 / 3 的值是多少？' },
    reasons: translate(levels.level1.reasons, {
      truncate: '直接去掉小数点后面的部分',
      round: '四舍五入到最近的整数',
      floor: '往下取更小的那个整数',
      ceil: '往上取更大的那个整数',
      decimal: '保留小数点后面的部分',
      other,
    } satisfies Record<DivisionReasonId, string>),
    transfer: {
      ...levels.level1.transfer,
      prompt: zhPairedTransfer[0].prompt,
      hint: '看看两道题的操作数类型。两个商分别朝零的方向取整，会得到什么结果？',
      feedback: '两道题的操作数都是 int。C 会把商向零截断，所以 2.8 变成 2，−4.25 变成 −4。',
    },
  },
  level2: {
    title: '赋值与比较',
    badge: labBadge,
    initial: { ...levels.level2.initial, prompt: '程序会输出什么？a 最后的值是多少？' },
    reasons: translate(levels.level2.reasons, {
      compare: '我看 a 原来是不是 5。',
      test_only: '我只判断了 5，没有改动 a。',
      store: '我先把 5 存入 a，再判断新值。',
      invalid: '我觉得这里写一个 = 会报错。',
      other,
    }),
    transfer: {
      ...levels.level2.transfer,
      prompt: '会执行哪个分支？x 最后的值是多少？',
      code: levels.level2.transfer.code.replace('/* if branch */', '/* if 分支 */').replace('/* else branch */', '/* else 分支 */'),
      hint: '看看单个 = 把什么值存入了 x，再判断条件的值是否为零。',
      feedback: '赋值操作把 −2 存入 x。赋值表达式的值非零，所以进入 if 分支。',
    },
  },
  level3: {
    title: '数组边界',
    badge: labBadge,
    initial: { ...levels.level3.initial, prompt: '执行这条写入语句时会发生什么？' },
    reasons: translate(levels.level3.reasons, {
      one_based: '我从 1 开始给元素编号。',
      outside: '我从 0 开始数，发现已经没位置了。',
      grow: '我觉得数组会自动增加一个位置。',
      checked: '我觉得 C 会安全地阻止这次写入。',
      other,
    }),
    transfer: {
      ...levels.level3.transfer,
      prompt: '执行这个循环时会发生什么？',
      hint: '列出所有有效下标，再看看最后一次循环用的下标。',
      feedback: '有效下标是 0 到 3。当 i = 4 时，+= 会尝试读写数组范围外的元素，导致未定义行为。把循环条件改成 i < 4 就能避免这次越界。',
    },
  },
}

export function getLevel(id: LevelId, locale: Locale): DisplayLevel {
  return locale === 'zh' ? zhLevels[id] : levels[id]
}
