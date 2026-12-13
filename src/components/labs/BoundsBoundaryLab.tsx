import { useState } from 'react'
import { CircleCheck, RotateCcw, TriangleAlert } from 'lucide-react'

const initialValues = [10, 20, 30, 40, 50]

export default function BoundsBoundaryLab({ onInteract }: { onInteract: () => void }) {
  const [values, setValues] = useState(initialValues)
  const [index, setIndex] = useState<number | null>(null)
  const halted = index !== null && (index < 0 || index >= values.length)

  function write(target: number) {
    onInteract()
    setIndex(target)
    if (target >= 0 && target < values.length) {
      setValues(values.map((value, i) => (i === target ? 99 : value)))
    }
  }

  function boundary(target: -1 | 5) {
    return (
      <button
        type="button"
        disabled={halted}
        onClick={() => write(target)}
        className={`flex min-w-0 flex-col items-center justify-center gap-1 border-rose-400 text-rose-800 [writing-mode:vertical-rl] enabled:hover:bg-rose-100 sm:[writing-mode:horizontal-tb]
          ${target === -1 ? 'rounded-l-xl border-r-4' : 'rounded-r-xl border-l-4'}
          ${index === target ? 'bg-rose-200' : 'bg-rose-50'}`}
      >
        <code className="text-xs font-bold sm:text-sm">arr[{target}]</code>
        <span className="text-[10px] font-bold tracking-wide">OUT OF BOUNDS</span>
      </button>
    )
  }

  return (
    <section aria-labelledby="bounds-heading">
      <h2 id="bounds-heading" className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
        Where can you write safely?
      </h2>
      <p className="mt-1 text-sm text-slate-600">
        Choose an index to write <code className="font-semibold">99</code>. Try a red boundary to see where C’s guarantees end.
      </p>
      <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
        <code className="text-sm font-semibold text-slate-800">int arr[5] = {'{10, 20, 30, 40, 50}'};</code>
        <button
          type="button"
          className="flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          onClick={() => {
            setValues(initialValues)
            setIndex(null)
          }}
        >
          <RotateCcw size={15} aria-hidden="true" /> Reset Array
        </button>
      </div>
      <div
        role="group"
        aria-label="Array indices and boundaries"
        className="@container mt-3 grid min-h-32 grid-cols-[2.5rem_repeat(5,minmax(0,1fr))_2.5rem] max-sm:-mx-3 sm:grid-cols-[7rem_repeat(5,minmax(0,1fr))_7rem]"
      >
        {boundary(-1)}
        {values.map((value, i) => (
          <button
            type="button"
            key={i}
            disabled={halted}
            onClick={() => write(i)}
            className={`flex min-w-0 flex-col items-center justify-center gap-3 border-y border-slate-200 font-mono focus-visible:z-10 enabled:hover:bg-indigo-50 disabled:opacity-50
              ${i > 0 ? 'border-l' : ''}
              ${index === i ? 'bg-emerald-50 ring-2 ring-emerald-500 ring-inset' : 'bg-white'}`}
          >
            <span className="text-[clamp(9px,3.4cqw,14px)] font-medium text-slate-600">arr[{i}]</span>
            <span className={`text-lg font-bold sm:text-2xl ${value === 99 ? 'text-emerald-700' : 'text-slate-900'}`}>
              {value}
            </span>
          </button>
        ))}
        {boundary(5)}
      </div>
      {halted ? (
        <div role="alert" className="mt-4 flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm leading-relaxed text-rose-950">
          <TriangleAlert size={19} className="mt-0.5 shrink-0 text-rose-700" aria-hidden="true" />
          <div>
            <h3 className="font-bold">Out-of-Bounds Write — Undefined Behavior</h3>
            <p className="mt-1">
              {index === -1 ? (
                <>Forming <code>arr - 1</code>, a pointer before the first element, already causes undefined behavior, even before a read or write at <code>arr[-1]</code>.</>
              ) : (
                <>C allows <code>arr + 5</code>, a one-past-the-end pointer. Dereferencing it to read or write <code>arr[5]</code> causes undefined behavior.</>
              )}
            </p>
            <p className="mt-1">
              C requires no bounds check and makes <strong>no guarantee</strong> about the outcome. The program may corrupt memory, crash, or appear to work.
            </p>
            <p className="mt-1 font-medium">Select Reset Array to try again.</p>
            <p className="mt-2 text-xs">ISO/IEC 9899:2011 C11 §§6.5.6, 6.5.2.1, 6.5.3.2</p>
          </div>
        </div>
      ) : (
        <div role="status" className="mt-4 flex items-center gap-2 rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-700">
          {index === null ? 'Five elements give you five valid indices, from 0 through 4.' : (
            <>
              <CircleCheck size={17} className="shrink-0 text-emerald-700" aria-hidden="true" />
              <span>Wrote <code className="font-semibold">99</code> to <code className="font-semibold">arr[{index}]</code> within the array.</span>
            </>
          )}
        </div>
      )}
    </section>
  )
}
