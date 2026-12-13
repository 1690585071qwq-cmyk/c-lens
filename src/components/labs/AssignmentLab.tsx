import { useState } from 'react'
import { ArrowRight, Box, CheckCircle2, Circle, GitBranch, ToggleRight } from 'lucide-react'
import { useLocale } from '../../i18n/locale'

const cases = [
  {
    id: 'assign5',
    expression: 'if (a = 5)',
    after: 5,
    value: 5,
    explanation: 'The single = stores 5 in a. The assignment also gives the condition the value 5, so the if branch runs.',
    explanationZh: '单个等号 = 把 5 赋给 a。赋值表达式的值也是 5，非零，所以进入 if 分支。',
  },
  {
    id: 'equal5',
    expression: 'if (a == 5)',
    after: 1,
    value: 0,
    explanation: 'The double == compares 1 with 5. They differ, so the comparison gives 0 and leaves a unchanged.',
    explanationZh: '双等号 == 比较 1 和 5 是否相等。两者不相等，比较结果为 0，a 仍然是 1。',
  },
  {
    id: 'assign0',
    expression: 'if (a = 0)',
    after: 0,
    value: 0,
    explanation: 'The single = stores 0 in a. Because the assignment evaluates to 0, the condition fails and the else branch runs.',
    explanationZh: '单个等号 = 把 0 赋给 a。赋值表达式的值为 0，所以条件不成立，进入 else 分支。',
  },
]

interface Props {
  visited: readonly string[]
  onInteract: (visit: string) => void
}

export default function AssignmentLab({ visited, onInteract }: Props) {
  const zh = useLocale() === 'zh'
  const [selected, setSelected] = useState(0)
  const { after, value, explanation, explanationZh } = cases[selected]
  const changed = after !== 1
  const nonZero = value !== 0

  return (
    <section aria-labelledby="assignment-heading">
      <h2 id="assignment-heading" className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
        {zh ? '条件表达式是怎么执行的？' : 'What happens inside the condition?'}
      </h2>
      <p className="mt-1 text-sm text-slate-600">
        {zh ? '切换表达式，观察每次运行的结果。每次都从 ' : 'Switch expressions to trace each run from '}
        <code className="font-semibold">int a = 1;</code>{zh && ' 开始。'}
      </p>
      <div role="group" aria-label={zh ? '选择条件表达式' : 'Choose a condition'} className="mt-5 grid gap-1.5 rounded-xl bg-slate-900 p-1.5 sm:grid-cols-3">
        {cases.map(({ expression, id }, index) => (
          <button
            type="button"
            key={expression}
            aria-pressed={selected === index}
            onClick={() => {
              if (index === selected) return
              setSelected(index)
              onInteract(id)
            }}
            className="flex items-center justify-center gap-2 rounded-lg py-2.5 font-mono text-sm font-semibold text-slate-200 hover:bg-slate-800 focus-visible:outline-white aria-pressed:bg-indigo-600 aria-pressed:text-white sm:text-base"
          >
            {expression}
            {index > 0 && (visited.includes(id) ? (
              <span role="img" aria-label={zh ? '已查看' : 'Visited'}><CheckCircle2 size={16} className="text-emerald-300" /></span>
            ) : (
              <span role="img" aria-label={zh ? '未查看' : 'Not visited'}><Circle size={16} className="text-slate-400" /></span>
            ))}
          </button>
        ))}
      </div>

      <div aria-live="polite" aria-atomic="true">
        <dl className="my-4 grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-slate-200 p-4">
            <dt className="flex items-center gap-2 text-sm font-semibold text-slate-600">
              <Box size={17} aria-hidden="true" /> {zh ? '内存中 a 的值' : 'Memory cell a'}
            </dt>
            <dd className="mt-3 flex items-center gap-3 font-mono text-xl font-bold">
              <span className="sr-only">{zh ? '执行前' : 'Before'}</span>
              <span className="grid size-10 place-items-center rounded-lg bg-slate-100 text-slate-600">1</span>
              <ArrowRight className="text-slate-400" size={18} aria-hidden="true" />
              <span className="sr-only">{zh ? '执行后' : 'After'}</span>
              <span className={`grid size-10 place-items-center rounded-lg ${changed ? 'bg-amber-100 text-amber-900' : 'bg-slate-100 text-slate-600'}`}>
                {after}
              </span>
            </dd>
            <dd className={`mt-2 text-sm font-medium ${changed ? 'text-amber-800' : 'text-slate-600'}`}>
              {zh ? (changed ? '值已改变' : '值未改变') : (changed ? 'Value changed' : 'Unchanged')}
            </dd>
          </div>
          <div className="rounded-xl border border-slate-200 p-4">
            <dt className="flex items-center gap-2 text-sm font-semibold text-slate-600">
              <ToggleRight size={17} aria-hidden="true" /> {zh ? '条件表达式的值' : 'Condition value'}
            </dt>
            <dd className="mt-3 flex h-10 items-center gap-3 font-mono text-xl font-bold text-slate-900">
              {value}
              <span className={`rounded-md px-2 py-1 text-sm ${nonZero ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'}`}>
                {zh ? (nonZero ? '非零' : '零') : (nonZero ? 'non-zero' : 'zero')}
              </span>
            </dd>
            <dd className="mt-2 text-sm text-slate-600">
              {zh ? (nonZero ? '非零 → 进入 if 分支' : '0 → 进入 else 分支')
                : (nonZero ? 'Non-zero → takes if branch' : 'Zero → takes else branch')}
            </dd>
          </div>
          <div className="rounded-xl border border-slate-200 p-4">
            <dt className="flex items-center gap-2 text-sm font-semibold text-slate-600">
              <GitBranch size={17} aria-hidden="true" /> {zh ? '执行的分支' : 'Branch taken'}
            </dt>
            <dd className="mt-3 flex h-10 items-center font-mono text-xl font-bold text-indigo-700">
              {nonZero ? 'if' : 'else'}
            </dd>
            <dd className="mt-2 text-sm text-slate-600">
              {zh ? '输出' : 'Prints'} <code className="font-semibold">{nonZero ? 'Match' : 'No match'}</code>
            </dd>
          </div>
        </dl>
        <p className="rounded-xl bg-indigo-50 px-4 py-3 text-sm leading-relaxed text-indigo-950">{zh ? explanationZh : explanation}</p>
      </div>
      <p className="mt-2 text-xs text-slate-600">C11 §§6.5.16, 6.5.9, 6.8.4.1</p>
    </section>
  )
}
