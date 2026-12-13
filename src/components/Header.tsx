import { ChartNoAxesColumn, Download, FileUser, RotateCcw } from 'lucide-react'
import { tagline, useLocale } from '../i18n/locale'

export type Panel = 'report' | 'sample' | 'export' | 'reset'

interface Props {
  pilot: boolean
  onOpen: (panel: Panel) => void
  onToggleLocale: () => void
}

export default function Header({ pilot, onOpen, onToggleLocale }: Props) {
  const locale = useLocale()
  const zh = locale === 'zh'
  const report = zh ? '诊断报告' : 'Diagnostic Report'
  const sample = zh ? '预览示例报告' : 'Preview Sample Report'
  const exportLabel = zh ? '导出会话 JSON' : 'Export Session JSON'
  const reset = zh ? '重置演示' : 'Reset Demo'
  return (
    <header className="app-header">
      <div className="header-content">
        <div className="flex shrink-0 items-center">
          <img src={`${import.meta.env.BASE_URL}mark.svg`} width="36" height="36" alt="" />
          <h1 className="ml-2 text-[23px] font-extrabold tracking-[-0.055em]">C-Lens</h1>
          {!pilot && <p className="tagline">{tagline[locale]}</p>}
        </div>
        <div className="toolbar">
          <button type="button" className="report-button" onClick={() => onOpen('report')} aria-label={report} title={report}>
            <ChartNoAxesColumn size={17} strokeWidth={2.6} /><span>{report}</span>
          </button>
          {!pilot && <button type="button" onClick={() => onOpen('sample')} aria-label={sample} title={sample}>
            <FileUser size={16} /><span>{sample}</span>
          </button>}
          <button type="button" onClick={() => onOpen('export')} aria-label={exportLabel} title={exportLabel}>
            <Download size={16} /><span>{exportLabel}</span>
          </button>
          <button type="button" onClick={() => onOpen('reset')} aria-label={reset} title={reset}>
            <RotateCcw size={16} /><span>{reset}</span>
          </button>
          <button type="button" className="locale-toggle" onClick={onToggleLocale}
            title={zh ? '切换到英语' : 'Switch to Simplified Chinese'} aria-pressed={zh}>
            <span lang="en" className={!zh ? 'active' : ''}>EN</span> / <span lang="zh-Hans" className={zh ? 'active' : ''}>中文</span>
          </button>
        </div>
      </div>
    </header>
  )
}
