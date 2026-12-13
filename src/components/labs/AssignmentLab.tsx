import { useState } from 'react'
import { ArrowRight, Box, GitBranch, ToggleRight } from 'lucide-react'

const cases = [
  {
    expression: 'if (a = 5)',
    after: 5,
    value: 5,
    explanation: 'The single = stores 5 in a. The assignment also gives the condition the value 5, so the if branch runs.',
  },
  {
    expression: 'if (a == 5)',
    after: 1,
    value: 0,
    explanation: 'The double == compares 1 with 5. They differ, so the comparison gives 0 and leaves a unchanged.',
  },
  {
    expression: 'if (a = 0)',
    after: 0,
    value: 0,
    explanation: 'The single = stores 0 in a. Because the assignment evaluates to 0, the condition fails and the else branch runs.',
  },
]

export default function AssignmentLab({ onInteract }: { onInteract: () => void }) {
  const [selected, setSelected] = useState(0)
  const { after, value, explanation } = cases[selected]
  const changed = after !== 1
  const nonZero = value !== 0

  return (
    <section aria-labelledby="assignment-heading">
      <h2 id="assignment-heading" className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
        What happens inside the condition?
      </h2>
      <p className="mt-1 text-sm text-slate-600">
        Switch expressions to trace each run from <code className="font-semibold">int a = 1;</code>
      </p>
      <div role="group" aria-label="Choose a condition" className="mt-5 grid gap-1.5 rounded-xl bg-slate-900 p-1.5 sm:grid-cols-3">
        {cases.map(({ expression }, index) => (
          <button
            type="button"
            key={expression}
            aria-pressed={selected === index}
            onClick={() => {
              if (index === selected) return
              setSelected(index)
              onInteract()
            }}
            className="rounded-lg py-2.5 font-mono text-sm font-semibold text-slate-200 hover:bg-slate-800 focus-visible:outline-white aria-pressed:bg-indigo-600 aria-pressed:text-white sm:text-base"
          >
            {expression}
          </button>
        ))}
      </div>

      <div aria-live="polite" aria-atomic="true">
        <dl className="my-4 grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-slate-200 p-4">
            <dt className="flex items-center gap-2 text-sm font-semibold text-slate-600">
              <Box size={17} aria-hidden="true" /> Memory cell a
            </dt>
            <dd className="mt-3 flex items-center gap-3 font-mono text-xl font-bold">
              <span className="sr-only">Before</span>
              <span className="grid size-10 place-items-center rounded-lg bg-slate-100 text-slate-600">1</span>
              <ArrowRight className="text-slate-400" size={18} aria-hidden="true" />
              <span className="sr-only">After</span>
              <span className={`grid size-10 place-items-center rounded-lg ${changed ? 'bg-amber-100 text-amber-900' : 'bg-slate-100 text-slate-600'}`}>
                {after}
              </span>
            </dd>
            <dd className={`mt-2 text-sm font-medium ${changed ? 'text-amber-800' : 'text-slate-600'}`}>
              {changed ? 'Value changed' : 'Unchanged'}
            </dd>
          </div>
          <div className="rounded-xl border border-slate-200 p-4">
            <dt className="flex items-center gap-2 text-sm font-semibold text-slate-600">
              <ToggleRight size={17} aria-hidden="true" /> Condition value
            </dt>
            <dd className="mt-3 flex h-10 items-center gap-3 font-mono text-xl font-bold text-slate-900">
              {value}
              <span className={`rounded-md px-2 py-1 text-sm ${nonZero ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'}`}>
                {nonZero ? 'non-zero' : 'zero'}
              </span>
            </dd>
            <dd className="mt-2 text-sm text-slate-600">{nonZero ? 'Non-zero → takes if branch' : 'Zero → takes else branch'}</dd>
          </div>
          <div className="rounded-xl border border-slate-200 p-4">
            <dt className="flex items-center gap-2 text-sm font-semibold text-slate-600">
              <GitBranch size={17} aria-hidden="true" /> Branch taken
            </dt>
            <dd className="mt-3 flex h-10 items-center font-mono text-xl font-bold text-indigo-700">
              {nonZero ? 'if' : 'else'}
            </dd>
            <dd className="mt-2 text-sm text-slate-600">
              Prints <code className="font-semibold">{nonZero ? 'Match' : 'No match'}</code>
            </dd>
          </div>
        </dl>
        <p className="rounded-xl bg-indigo-50 px-4 py-3 text-sm leading-relaxed text-indigo-950">{explanation}</p>
      </div>
      <p className="mt-2 text-xs text-slate-600">C11 §§6.5.16, 6.5.9, 6.8.4.1</p>
    </section>
  )
}
