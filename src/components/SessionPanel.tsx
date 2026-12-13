import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowDown, Copy, Download, X } from 'lucide-react'
import { useLocale } from '../i18n/locale'
import { createSampleStudentSession } from '../utils/storage'
import { downloadSession, serializeSession } from '../utils/exportSession'
import type { SessionRecord } from '../types/diagnostic'
import type { Panel } from './Header'
import DiagnosticReport from './DiagnosticReport'

const titles = {
  en: {
    report: 'Diagnostic Report',
    sample: 'Sample Student Report',
    export: 'Export Session JSON',
    reset: 'Reset this session?',
  },
  zh: {
    report: '诊断报告',
    sample: '学生报告示例',
    export: '导出会话 JSON',
    reset: '要重置本次会话吗？',
  },
}

const exportMessages = {
  en: {
    initial: 'Download requested. If the file didn’t save, copy the JSON below.',
    unavailable: 'Download unavailable. You can copy the JSON below.',
    copied: 'Session JSON copied.',
    selected: 'The JSON is selected. Use your device’s Copy command.',
    requested: 'Download requested.',
    blocked: 'Download blocked. Use Copy JSON instead.',
  },
  zh: {
    initial: '已请求下载。若文件未保存，请复制下方的 JSON。',
    unavailable: '暂时无法下载。你可以复制下方的 JSON。',
    copied: '已复制会话 JSON。',
    selected: '已选中 JSON。请使用设备的复制功能。',
    requested: '已请求下载。',
    blocked: '下载被阻止，请点击“复制 JSON”。',
  },
}

interface Props {
  panel: Panel
  session: SessionRecord
  onClose: () => void
  onReset: () => void
  downloadStarted: boolean
}

function ExportPreview({ session, downloadStarted }: Pick<Props, 'session' | 'downloadStarted'>) {
  const locale = useLocale()
  const zh = locale === 'zh'
  const text = serializeSession(session)
  const field = useRef<HTMLTextAreaElement>(null)
  const [message, setMessage] = useState<keyof typeof exportMessages.en>(downloadStarted ? 'initial' : 'unavailable')

  async function copy() {
    try {
      await navigator.clipboard.writeText(text)
      setMessage('copied')
    } catch {
      field.current?.select()
      setMessage('selected')
    }
  }

  return (
    <>
      <p className="text-sm text-slate-700" role="status">{exportMessages[locale][message]}</p>
      <textarea ref={field} className="text-field my-4 h-[40vh] font-mono text-xs" aria-label={zh ? '会话 JSON' : 'Session JSON'} readOnly value={text} />
      <p className="text-sm text-slate-600">
        {zh ? '导出内容包含你填写的文字。分享前请检查是否含有个人信息。'
          : 'Your written responses are included. Check for personal details before sharing.'}
      </p>
      <div className="mt-5 flex flex-wrap justify-end gap-3">
        <button type="button" className="btn-outline" onClick={() => {
          setMessage(downloadSession(session) ? 'requested' : 'blocked')
        }}><Download size={16} /> {zh ? '下载 JSON' : 'Download JSON'}</button>
        <button type="button" className="btn-primary" onClick={copy}><Copy size={16} /> {zh ? '复制 JSON' : 'Copy JSON'}</button>
      </div>
    </>
  )
}

export default function SessionPanel({ panel, session, onClose, onReset, downloadStarted }: Props) {
  const locale = useLocale()
  const zh = locale === 'zh'
  const dialog = useRef<HTMLDialogElement>(null)
  const content = useRef<HTMLDivElement>(null)
  const [moreBelow, setMoreBelow] = useState(false)
  const report = panel === 'report' || panel === 'sample'
  const record = useMemo(() => panel === 'sample' ? createSampleStudentSession(locale) : session, [panel, locale, session])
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
        <h2 className="text-xl font-bold tracking-tight" id="panel-title">{titles[locale][panel]}</h2>
        {moreBelow && <span className="ml-auto flex shrink-0 items-center gap-1 text-xs font-medium text-indigo-700">
          <ArrowDown size={14} /> <span className="hidden sm:inline">{zh ? '向下滚动查看更多' : 'Scroll for more'}</span>
        </span>}
        <button type="button" aria-label={zh ? '关闭' : 'Close'} className="icon-button" onClick={onClose}><X size={20} /></button>
      </div>
      <div className="panel-body p-5 sm:p-7" ref={content}>
        {report && <DiagnosticReport session={record} sample={panel === 'sample'} />}
        {panel === 'export' && <ExportPreview session={record} downloadStarted={downloadStarted} />}
        {panel === 'reset' && (
          <>
            <p className="text-sm leading-relaxed text-slate-600">
              {zh
                ? `重置会清除本设备上${session.mode === 'pilot' ? '试测' : '默认'}模式下全部三关的答案和进度。如需保留记录，请先导出会话。`
                : `Resetting clears your answers and progress for all three levels in ${session.mode === 'pilot' ? 'pilot' : 'default'} mode on this device. Export your session first if you need a copy.`}
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button type="button" className="btn-outline" onClick={onClose}>{zh ? '取消' : 'Cancel'}</button>
              <button type="button" className="btn-primary bg-rose-600 enabled:hover:bg-rose-700" onClick={onReset}>{zh ? '重置演示' : 'Reset Demo'}</button>
            </div>
          </>
        )}
      </div>
    </dialog>
  )
}
