import { useState } from 'react'
import { ArrowRight, ScanEye, X } from 'lucide-react'
import { useLocale } from '../i18n/locale'
import { CounterexampleComparison } from './labs/DivisionCounterexample'
import LensArt from './LensArt'

const learners = [
  { letter: 'A', rule: { en: 'Rounded to nearest', zh: '四舍五入到最近的整数' }, id: 'eight_div_three' },
  { letter: 'B', rule: { en: 'Moved down to lower whole number', zh: '往下取更小的那个整数' }, id: 'neg_seven_div_three' },
] as const

function Avatar({ second }: { second: boolean }) {
  return (
    <svg className="size-10 shrink-0 rounded-full" viewBox="0 0 48 48" fill="none" aria-hidden="true">
      <rect width="48" height="48" fill={second ? '#baf3e8' : '#dcd7ff'} />
      {second ? (
        <path fill="#1d2746" d="M11 25Q9 8 24 8q14-1 13 17Z" />
      ) : (
        <path fill="#332954" d="M10 35C6 15 14 7 24 7s18 8 14 28l-14 5Z" />
      )}
      <path d="M6 50c2-14 11-16 18-16s16 2 18 16" fill={second ? '#0b9085' : '#6955dc'} />
      <path d="M20 29v6q4 6 8 0v-6" fill={second ? '#be7651' : '#ed9c73'} />
      <path d="M13 22a2.3 2.3 0 0 0 0 5c4 11 18 11 22 0a2.3 2.3 0 0 0 0-5v-4l-10-5-12 4Z" fill={second ? '#de9466' : '#ffc093'} />
      {second ? (
        <path d="M12 23c-5-2-4-8-1-9q-1-6 6-6 3-6 10-2 7-3 8 4 8 4 1 13l-2-6q-8 3-13-1-1 4-7 3Z" fill="#1d2746" />
      ) : (
        <path d="M11 24q0-15 13-15t13 15q-10-2-15-9-3 6-11 9" fill="#332954" />
      )}
      <g fill="#30253f"><ellipse cx="19" cy="24" rx="1.1" ry="1.5"/><ellipse cx="29" cy="24" rx="1.1" ry="1.5"/></g>
      <path d="M22 29q2 2 4 0" stroke="#782f28" strokeWidth="1.2" strokeLinecap="round" />
      {second && <g stroke="#212341" strokeWidth="1.4"><circle cx="18.5" cy="24" r="4"/><circle cx="29.5" cy="24" r="4"/><path d="M22.5 24h3"/></g>}
    </svg>
  )
}

export default function JudgeSpotlight() {
  const locale = useLocale()
  const zh = locale === 'zh'
  const [preview, setPreview] = useState<typeof learners[number] | null>(null)
  const learnerLabel = zh ? '学习者' : 'Learner'
  return (
    <section aria-labelledby="spotlight-title" className="spotlight">
      <div className="spotlight-grid">
        <div>
          <div className="eyebrow"><ScanEye size={17} /> {zh ? '评委演示' : 'Judge Spotlight'}</div>
          <h2 id="spotlight-title" className="mt-2 text-[1.55rem] leading-tight font-bold tracking-tight">
            {zh ? '答案相同，规则不同。' : 'Same answer, different rules.'}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            {zh ? '两位学习者都认为，在 C 中 ' : 'Two learners both answer '}
            <code className="whitespace-nowrap font-bold text-indigo-700">7 / 3 = 2</code>
            {zh ? '。点击任一规则，看看 C-Lens 如何为他们分别选出最小反例。'
              : ' in C. Click either rule to see how C-Lens sends them to different minimal counterexamples.'}
          </p>
        </div>
        <LensArt />
        <div className="grid gap-2.5">
          {learners.map(learner => (
            <button
              type="button"
              key={learner.id}
              className="learner"
              aria-expanded={preview === learner}
              aria-controls="spotlight-result"
              onClick={() => setPreview(preview === learner ? null : learner)}
            >
              <Avatar second={learner.letter === 'B'} />
              <span className="grow">
                <span className={learner.letter === 'A' ? 'text-indigo-700' : 'text-teal-700'}>{learnerLabel} {learner.letter}</span>
                <span className="mt-0.5 block text-sm font-semibold text-slate-900">“{learner.rule[locale]}”</span>
              </span>
              <ArrowRight size={18} className="shrink-0 text-indigo-600" />
            </button>
          ))}
        </div>
      </div>
      <div id="spotlight-result" aria-live="polite">
        {preview && (
          <div className="mt-4 rounded-xl border border-indigo-100 bg-white p-4 sm:p-5">
            <div className="mb-3 flex items-center justify-between gap-3">
              <h3 className="font-bold">{learnerLabel} {preview.letter} · {zh ? '反例预览' : 'Counterexample preview'}</h3>
              <button type="button" aria-label={zh ? '关闭预览' : 'Close preview'} className="icon-button" onClick={() => setPreview(null)}><X size={18} /></button>
            </div>
            <CounterexampleComparison id={preview.id} />
          </div>
        )}
      </div>
    </section>
  )
}
