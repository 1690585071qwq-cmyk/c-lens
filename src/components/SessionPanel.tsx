import { useEffect, useRef, useState } from 'react'
import { ArrowDown, Copy, Download, X } from 'lucide-react'
import { createSampleStudentSession } from '../utils/storage'
import { downloadSession, serializeSession } from '../utils/exportSession'
import type { SessionRecord } from '../types/diagnostic'
import type { Panel } from './Header'
import DiagnosticReport from './DiagnosticReport'

const titles: Record<Panel, string> = {
  report: 'Diagnostic Report',
  sample: 'Sample Student Report',
  export: 'Export Session JSON',
  reset: 'Reset this session?',
}

interface Props {
  panel: Panel
  session: SessionRecord
  onClose: () => void
  onReset: () => void
  downloadStarted: boolean
}

function ExportPreview({ session, downloadStarted }: Pick<Props, 'session' | 'downloadStarted'>) {
  const text = serializeSession(session)
  const field = useRef<HTMLTextAreaElement>(null)
  const [message, setMessage] = useState(downloadStarted
    ? 'Download requested. If the file didn’t save, copy the JSON below.'
    : 'Download unavailable. You can copy the JSON below.')

  async function copy() {
    try {
      await navigator.clipboard.writeText(text)
      setMessage('Session JSON copied.')
    } catch {
      field.current?.select()
      setMessage('The JSON is selected. Use your device’s Copy command.')
    }
  }

  return (
    <>
      <p className="text-sm text-slate-700" role="status">{message}</p>
      <textarea ref={field} className="text-field my-4 h-[40vh] font-mono text-xs" aria-label="Session JSON" readOnly value={text} />
      <p className="text-sm text-slate-600">Your written responses are included. Check for personal details before sharing.</p>
      <div className="mt-5 flex flex-wrap justify-end gap-3">
        <button type="button" className="btn-outline" onClick={() => {
          setMessage(downloadSession(session) ? 'Download requested.' : 'Download blocked. Use Copy JSON instead.')
        }}><Download size={16} /> Download JSON</button>
        <button type="button" className="btn-primary" onClick={copy}><Copy size={16} /> Copy JSON</button>
      </div>
    </>
  )
}

export default function SessionPanel({ panel, session, onClose, onReset, downloadStarted }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const content = useRef<HTMLDivElement>(null)
  const [moreBelow, setMoreBelow] = useState(false)
  const report = panel === 'report' || panel === 'sample'
  const [record] = useState(() => panel === 'sample' ? createSampleStudentSession() : session)
  useEffect(() => {
    const element = dialog.current!
    element.showModal()
    if (!report) return () => element.close()
    const measure = () => setMoreBelow(element.scrollHeight - element.scrollTop > element.clientHeight + 1)
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    observer.observe(content.current!)
    element.addEventListener('scroll', measure)
    return () => {
      element.removeEventListener('scroll', measure)
      observer.disconnect()
      element.close()
    }
  }, [report])

  return (
    <dialog ref={dialog} aria-labelledby="panel-title" className={`panel panel-${panel}`} onCancel={onClose}>
      <div className="panel-heading sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-slate-200 bg-white px-5 py-4 sm:px-7">
        <h2 className="text-xl font-bold tracking-tight" id="panel-title">{titles[panel]}</h2>
        {moreBelow && <span className="ml-auto flex shrink-0 items-center gap-1 text-xs font-medium text-indigo-700">
          <ArrowDown size={14} /> <span className="hidden sm:inline">Scroll for more</span>
        </span>}
        <button type="button" aria-label="Close" className="icon-button" onClick={onClose}><X size={20} /></button>
      </div>
      <div className="panel-body p-5 sm:p-7" ref={content}>
        {report && <DiagnosticReport session={record} sample={panel === 'sample'} />}
        {panel === 'export' && <ExportPreview session={record} downloadStarted={downloadStarted} />}
        {panel === 'reset' && (
          <>
            <p className="text-sm leading-relaxed text-slate-600">
              Resetting clears your answers and progress for all three levels in {session.mode === 'pilot' ? 'pilot' : 'default'} mode on this device.
              Export your session first if you need a copy.
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button type="button" className="btn-outline" onClick={onClose}>Cancel</button>
              <button type="button" className="btn-primary bg-rose-600 enabled:hover:bg-rose-700" onClick={onReset}>Reset Demo</button>
            </div>
          </>
        )}
      </div>
    </dialog>
  )
}
