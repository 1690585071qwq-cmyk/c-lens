import { useEffect, useState } from 'react'
import { Check, HardDrive } from 'lucide-react'
import Header, { type Panel } from './components/Header'
import JudgeSpotlight from './components/JudgeSpotlight'
import LevelCard from './components/LevelCard'
import SessionPanel from './components/SessionPanel'
import { downloadSession } from './utils/exportSession'
import { loadWorkspace, saveWorkspace } from './utils/storage'
import { levelIds, levels } from './data/levels'
import { createWorkspace, reduceWorkspace, type Action } from './engine/workspace'

const pilot = new URLSearchParams(window.location.search).get('pilot') === '1'
const mode = pilot ? 'pilot' : 'default'

export default function App() {
  const [state, setState] = useState(() => loadWorkspace(mode))
  const [panel, setPanel] = useState<Panel | null>(null)
  const [saved, setSaved] = useState(true)
  const [downloadStarted, setDownloadStarted] = useState(false)
  useEffect(() => { setSaved(saveWorkspace(state)) }, [state])

  function openPanel(next: Panel) {
    if (next === 'export') setDownloadStarted(downloadSession(state.session))
    setPanel(next)
  }
  const dispatch = (action: Action) => setState(prev => reduceWorkspace(prev, action))
  const completed = levelIds.filter(id => state.stages[id] === 'complete').length

  return (
    <>
      <Header pilot={pilot} onOpen={openPanel} />
      <main className="workspace" key={state.session.startedAt}>
        {!pilot && <JudgeSpotlight />}
        <div className="level-nav">
          <nav aria-label="Levels">
            {levelIds.map((id, i) => (
              <button key={id} onClick={() => dispatch({ type: 'switch', level: id })}
                aria-current={state.active === id ? 'page' : undefined}>
                <span className={state.stages[id] === 'complete' ? 'completed' : ''}>
                  {state.stages[id] === 'complete' ? <Check size={15} /> : i + 1}
                </span>
                {levels[id].title}
              </button>
            ))}
          </nav>
          <div className="completion">
            <span>{completed} of 3 completed</span>
            <span className="flex gap-1" aria-hidden="true">
              {levelIds.map((id, i) => <span className={i < completed ? 'bg-emerald-500' : 'bg-slate-200'} key={id} />)}
            </span>
          </div>
        </div>
        <LevelCard state={state} dispatch={dispatch} openReport={() => setPanel('report')} />
        {!saved && (
          <p role="alert" className="mt-4 flex items-center gap-2 text-sm text-amber-900">
            <HardDrive size={16} /> Local saving is unavailable. Export Session JSON before closing this page.
          </p>
        )}
      </main>
      {panel && (
        <SessionPanel panel={panel} session={state.session} downloadStarted={downloadStarted}
          onClose={() => setPanel(null)} onReset={() => {
            setState(createWorkspace(mode))
            setPanel(null)
          }} />
      )}
    </>
  )
}
