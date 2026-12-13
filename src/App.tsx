import { useEffect, useState } from 'react'
import { Check, HardDrive } from 'lucide-react'
import Header, { type Panel } from './components/Header'
import JudgeSpotlight from './components/JudgeSpotlight'
import LevelCard from './components/LevelCard'
import SessionPanel from './components/SessionPanel'
import { downloadSession } from './utils/exportSession'
import { clearWorkspace, loadWorkspace, saveWorkspace } from './utils/storage'
import { levelIds } from './data/levels'
import { getLevel } from './i18n/levels'
import { LocaleContext, localeUrl, parseLocale, tagline } from './i18n/locale'
import { createWorkspace, reduceWorkspace, type Action } from './engine/workspace'

export default function App() {
  const [state, setState] = useState(() => {
    const { search } = window.location
    const pilot = new URLSearchParams(search).get('pilot') === '1'
    return loadWorkspace(pilot ? 'pilot' : 'default', parseLocale(search))
  })
  const { locale, mode } = state.session
  const pilot = mode === 'pilot'
  const zh = locale === 'zh'
  const [panel, setPanel] = useState<Panel | null>(null)
  const [saved, setSaved] = useState(true)
  const [downloadStarted, setDownloadStarted] = useState(false)

  useEffect(() => {
    document.documentElement.lang = zh ? 'zh-Hans' : 'en'
    document.title = `C-Lens | ${tagline[locale]}`
    document.querySelector('meta[name="description"]')?.setAttribute('content', zh
      ? '预测 C 表达式的结果，在交互实验中验证想法，再用新题检验理解。'
      : 'Predict C expressions, test your rule in an interactive lab, and try it on a new problem.')
  }, [locale, zh])

  // Persist learner actions only. Opening the app, previews and resets must leave an empty key absent.
  function dispatch(action: Action) {
    const next = reduceWorkspace(state, action)
    if (next === state) return
    setState(next)
    setSaved(saveWorkspace(next))
  }

  function openPanel(next: Panel) {
    if (next === 'export') setDownloadStarted(downloadSession(state.session))
    setPanel(next)
  }

  function toggleLocale() {
    const next = zh ? 'en' : 'zh'
    window.history.replaceState(window.history.state, '', localeUrl(window.location.href, next))
    dispatch({ type: 'locale', locale: next })
  }

  const completed = levelIds.filter(id => state.stages[id] === 'complete').length

  return (
    <LocaleContext.Provider value={locale}>
      <Header pilot={pilot} onOpen={openPanel} onToggleLocale={toggleLocale} />
      <main className="workspace" key={state.session.startedAt}>
        {!pilot && <JudgeSpotlight />}
        <div className="level-nav">
          <nav aria-label={zh ? '关卡' : 'Levels'}>
            {levelIds.map((id, i) => (
              <button type="button" key={id} onClick={() => dispatch({ type: 'switch', level: id })}
                aria-current={state.active === id ? 'page' : undefined}>
                <span className={state.stages[id] === 'complete' ? 'completed' : ''}>
                  {state.stages[id] === 'complete' ? <Check size={15} /> : i + 1}
                </span>
                {getLevel(id, locale).title}
              </button>
            ))}
          </nav>
          <div className="completion">
            <span>{zh ? `已完成 ${completed} / 3 关` : `${completed} of 3 completed`}</span>
            <span className="flex gap-1" aria-hidden="true">
              {levelIds.map((id, i) => <span className={i < completed ? 'bg-emerald-500' : 'bg-slate-200'} key={id} />)}
            </span>
          </div>
        </div>
        <LevelCard state={state} dispatch={dispatch} openReport={() => setPanel('report')} />
        {!saved && (
          <p role="alert" className="mt-4 flex items-center gap-2 text-sm text-amber-900">
            <HardDrive size={16} /> {zh ? '无法在本地保存。关闭页面前，请先导出会话 JSON。'
              : 'Local saving is unavailable. Export Session JSON before closing this page.'}
          </p>
        )}
      </main>
      {panel && (
        <SessionPanel panel={panel} session={state.session} downloadStarted={downloadStarted}
          onClose={() => setPanel(null)} onReset={() => {
            setSaved(clearWorkspace(mode))
            setState(createWorkspace(mode, locale))
            setPanel(null)
          }} />
      )}
    </LocaleContext.Provider>
  )
}
