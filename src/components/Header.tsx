import { ChartNoAxesColumn, Download, FileUser, RotateCcw } from 'lucide-react'
import mark from '/mark.svg'

export type Panel = 'report' | 'sample' | 'export' | 'reset'

export default function Header({ pilot, onOpen }: { pilot: boolean; onOpen: (panel: Panel) => void }) {
  return (
    <header className="app-header">
      <div className="header-content">
        <div className="flex shrink-0 items-center">
          <img src={mark} width="36" height="36" alt="" />
          <h1 className="ml-2 text-[23px] font-extrabold tracking-[-0.055em]">C-Lens</h1>
          {!pilot && <p className="tagline">What does a correct answer hide?</p>}
        </div>
        <div className="toolbar">
          <button type="button" className="report-button" onClick={() => onOpen('report')} aria-label="Diagnostic Report" title="Diagnostic Report">
            <ChartNoAxesColumn size={17} strokeWidth={2.6} /><span>Diagnostic Report</span>
          </button>
          {!pilot && <button type="button" onClick={() => onOpen('sample')} aria-label="Preview Sample Report" title="Preview Sample Report">
            <FileUser size={16} /><span>Preview Sample Report</span>
          </button>}
          <button type="button" onClick={() => onOpen('export')} aria-label="Export Session JSON" title="Export Session JSON">
            <Download size={16} /><span>Export Session JSON</span>
          </button>
          <button type="button" onClick={() => onOpen('reset')} aria-label="Reset Demo" title="Reset Demo">
            <RotateCcw size={16} /><span>Reset Demo</span>
          </button>
        </div>
      </div>
    </header>
  )
}
