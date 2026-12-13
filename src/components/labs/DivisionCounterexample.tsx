import { useState } from 'react'
import { Eye } from 'lucide-react'
import { examples, type ExampleId } from '../../data/counterexamples'
import { useLocale } from '../../i18n/locale'

function NegativeNumberLine() {
  const zh = useLocale() === 'zh'
  // On the interval [-3, 0], the exact quotient -7/3 lies 2/9 of the way across.
  return (
    <div aria-hidden="true" className="relative mx-3 h-22 font-mono text-xs font-semibold text-slate-600">
      <div className="absolute inset-x-0 top-15 h-0.5 bg-slate-300" />
      {[-3, -2, -1, 0].map(n => (
        <div key={n} className="absolute top-14 -translate-x-1/2 text-center" style={{ left: `${(n + 3) * 100 / 3}%` }}>
          <div className="mx-auto mb-1 h-2.5 w-0.5 bg-slate-400" />
          <span className={n === -3 ? 'text-amber-800' : n === -2 ? 'text-emerald-800' : ''}>{n}</span>
        </div>
      ))}
      <div className="absolute top-11 left-0 h-0.5 w-[22.222%] bg-amber-600">
        <span className="absolute inset-x-0 bottom-1 text-center font-sans whitespace-nowrap text-amber-800">{zh ? '向下取整' : 'Floor'}</span>
        <div className="absolute -top-[3px] left-0 size-2 rotate-45 border-b-2 border-l-2 border-amber-600" />
      </div>
      <div className="absolute top-11 left-[22.222%] h-0.5 w-[11.111%] bg-emerald-600">
        <span className="absolute inset-x-0 bottom-1 text-center font-sans text-emerald-800">C</span>
        <div className="absolute -top-[3px] right-0 size-2 rotate-45 border-t-2 border-r-2 border-emerald-600" />
      </div>
      <div className="absolute top-0 left-[22.222%] -translate-x-1/2 whitespace-nowrap text-indigo-700">
        -7/3 (-2.33…)
        <div className="mx-auto h-10 w-px bg-indigo-500" />
        <div className="mx-auto size-2.5 rounded-full bg-indigo-600 ring-2 ring-white" />
      </div>
    </div>
  )
}

export function CounterexampleComparison({ id }: { id: ExampleId }) {
  const zh = useLocale() === 'zh'
  const { left, right, explanation, zh: translated } = examples[id]
  const contrastsRule = id === 'eight_div_three' || id === 'neg_seven_div_three'
  return (
    <div className="space-y-3">
      <div className="grid gap-2 sm:grid-cols-2 sm:gap-4">
        <div className={`rounded-xl border px-4 py-3 ${contrastsRule
          ? 'border-amber-200 bg-amber-50 text-amber-900'
          : 'border-indigo-200 bg-indigo-50 text-indigo-900'}`}>
          <p className="text-sm font-semibold">{zh ? translated.leftLabel : left[0]}</p>
          <code className="text-lg font-bold">{left[1]}</code>
        </div>
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-emerald-900">
          <p className="text-sm font-semibold">{zh ? translated.rightLabel : right[0]}</p>
          <code className="text-lg font-bold">{right[1]}</code>
        </div>
      </div>
      {id === 'neg_seven_div_three' && <NegativeNumberLine />}
      <p className="text-sm leading-relaxed text-slate-700">
        {zh ? translated.explanation : explanation}{' '}
        <span className="whitespace-nowrap text-xs text-slate-500">
          {id === 'int_vs_float_pair' ? 'C11 §6.5.5, §6.3.1.8' : 'C11 §6.5.5'}
        </span>
      </p>
    </div>
  )
}

interface Props {
  id: ExampleId
  prediction: string | null
  onReveal: (answer: string) => void
}

export default function DivisionCounterexample({ id, prediction, onReveal }: Props) {
  const zh = useLocale() === 'zh'
  const [choice, setChoice] = useState<string | null>(null)
  const { expression, choices } = examples[id]

  if (prediction !== null) {
    return (
      <section aria-live="polite" className="space-y-4">
        <h2 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
          {zh ? '你的预测是 ' : 'You predicted '}<code className="whitespace-nowrap">{expression} = {prediction}</code>
          {id === 'int_vs_float_pair' && (zh
            ? <>。在 C 中，<code className="whitespace-nowrap">7 / 2</code> 的结果是 <code>3</code>。</>
            : <> — in C, <code className="whitespace-nowrap">7 / 2</code> is <code>3</code>.</>)}
        </h2>
        <CounterexampleComparison id={id} />
      </section>
    )
  }

  return (
    <section className="space-y-5">
      <h2 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
        {zh ? '这个表达式在 C 中的值是多少？' : 'What does this expression give in C?'}
      </h2>
      <div className="rounded-xl bg-slate-900 px-5 py-4 text-white">
        <p className="mb-2 text-xs text-slate-300">{zh ? 'C 表达式（两个操作数都是 int）' : 'C expression (both operands are int)'}</p>
        <code className="text-2xl font-semibold">{expression}</code>
      </div>
      <div role="group" aria-label={zh ? '你的预测' : 'Your prediction'} className="grid grid-cols-2 gap-3">
        {choices.map(answer => (
          <button
            type="button"
            key={answer}
            aria-pressed={choice === answer}
            onClick={() => setChoice(answer)}
            className="rounded-xl border border-slate-200 py-3 font-mono text-lg font-semibold text-slate-800 transition-colors hover:border-indigo-400 aria-pressed:border-indigo-600 aria-pressed:bg-indigo-50 aria-pressed:text-indigo-800 aria-pressed:ring-1 aria-pressed:ring-indigo-600"
          >
            {answer}
          </button>
        ))}
      </div>
      <div className="flex justify-end">
        <button type="button" className="btn-primary" disabled={choice === null} onClick={() => choice && onReveal(choice)}>
          <Eye size={17} aria-hidden="true" /> {zh ? '查看结果' : 'Reveal result'}
        </button>
      </div>
    </section>
  )
}
