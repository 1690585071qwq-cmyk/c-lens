import { useState } from 'react'
import { CircleCheck, RotateCcw, TriangleAlert } from 'lucide-react'
import { useLocale } from '../../i18n/locale'

const initialValues = [10, 20, 30, 40, 50]

function boundaryExplanation(beforeStart: boolean, zh: boolean) {
  if (beforeStart) {
    return zh
      ? <>计算 <code>arr - 1</code> 会形成指向首元素之前的指针。这本身就是未定义行为，即使没有读写 <code>arr[-1]</code> 也是如此。</>
      : <>Forming <code>arr - 1</code>, a pointer before the first element, already causes undefined behavior, even before a read or write at <code>arr[-1]</code>.</>
  }
  return zh
    ? <>C 允许用 <code>arr + 5</code> 形成尾后指针，指向最后一个元素的后一位。但解引用它来读写 <code>arr[5]</code> 会产生未定义行为。</>
    : <>C allows <code>arr + 5</code>, a one-past-the-end pointer. Dereferencing it to read or write <code>arr[5]</code> causes undefined behavior.</>
}

export default function BoundsBoundaryLab({ onInteract }: { onInteract: (visit: string) => void }) {
  const [values, setValues] = useState(initialValues)
  const [index, setIndex] = useState<number | null>(null)

  function write(target: number) {
    onInteract(`arr[${target}]`)
    setIndex(target)
    if (target >= 0 && target < values.length) {
      setValues(values.map((value, i) => (i === target ? 99 : value)))
    }
  }

  function reset() {
    setValues(initialValues)
    setIndex(null)
  }

  return <BoundsView values={values} index={index} write={write} reset={reset} />
}

export function BoundsView({ values, index, write, reset }: {
  values: readonly number[]
  index: number | null
  write: (target: number) => void
  reset: () => void
}) {
  const zh = useLocale() === 'zh'
  const halted = index !== null && (index < 0 || index >= values.length)

  function boundary(target: -1 | 5) {
    return (
      <button
        type="button"
        disabled={index === target}
        onClick={() => write(target)}
        className={`flex min-w-0 flex-col items-center justify-center gap-1 border-rose-400 text-rose-800 [writing-mode:vertical-rl] enabled:hover:bg-rose-100 sm:[writing-mode:horizontal-tb]
          ${target === -1 ? 'rounded-l-xl border-r-4' : 'rounded-r-xl border-l-4'}
          ${index === target ? 'bg-rose-200' : 'bg-rose-50'}`}
      >
        <code className="text-xs font-bold sm:text-sm">arr[{target}]</code>
        <span className="text-[10px] font-bold tracking-wide">{zh ? '越界' : 'OUT OF BOUNDS'}</span>
      </button>
    )
  }

  return (
    <section aria-labelledby="bounds-heading">
      <h2 id="bounds-heading" className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
        {zh ? '哪些位置可以安全写入？' : 'Where can you write safely?'}
      </h2>
      <p className="mt-1 text-sm text-slate-600">
        {zh ? '选择一个下标，写入 ' : 'Choose an index to write '}<code className="font-semibold">99</code>
        {zh ? '。试试两侧的红色边界，看看越界时会发生什么。' : '. Try a red boundary to see where C’s guarantees end.'}
      </p>
      <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
        <code className="text-sm font-semibold text-slate-800">int arr[5] = {'{10, 20, 30, 40, 50}'};</code>
        <button
          type="button"
          className="flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          onClick={reset}
        >
          <RotateCcw size={15} aria-hidden="true" /> {zh ? '重置数组' : 'Reset Array'}
        </button>
      </div>
      <div
        role="group"
        aria-label={zh ? '数组下标和边界' : 'Array indices and boundaries'}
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
            <h3 className="font-bold">{zh ? '越界写入属于未定义行为' : 'Out-of-Bounds Write — Undefined Behavior'}</h3>
            <p className="mt-1">{boundaryExplanation(index === -1, zh)}</p>
            <p className="mt-1">
              {zh
                ? <>C 标准不要求检查数组边界，对结果<strong>不作任何保证</strong>。程序可能破坏内存、崩溃，也可能看似正常。</>
                : <>C requires no bounds check and makes <strong>no guarantee</strong> about the outcome. The program may corrupt memory, crash, or appear to work.</>}
            </p>
            <p className="mt-1 font-medium">{zh ? '点击另一侧边界进行对比，或重置数组后重新写入。'
              : 'Select the opposite boundary to compare, or reset the array to write again.'}</p>
            <p className="mt-2 text-xs">ISO/IEC 9899:2011 C11 §§6.5.6, 6.5.2.1, 6.5.3.2</p>
          </div>
        </div>
      ) : (
        <div role="status" className="mt-4 flex items-center gap-2 rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-700">
          {index === null ? (zh ? '数组有 5 个元素，有效下标是 0 到 4。' : 'Five elements give you five valid indices, from 0 through 4.') : (
            <>
              <CircleCheck size={17} className="shrink-0 text-emerald-700" aria-hidden="true" />
              <span>
                {zh ? '已将 ' : 'Wrote '}<code className="font-semibold">99</code>{zh ? ' 写入 ' : ' to '}
                <code className="font-semibold">arr[{index}]</code>{zh ? '，下标有效。' : ' within the array.'}
              </span>
            </>
          )}
        </div>
      )}
    </section>
  )
}
