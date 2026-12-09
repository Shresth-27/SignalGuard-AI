import { useState } from 'react'
import { Eye, ShieldAlert } from 'lucide-react'
import { Dialog } from '../components/ui/Dialog'
import { EmptyStatePanel } from '../components/ui/EmptyStatePanel'

const VERIFICATION_MODULES = [
  {
    id: 'vol-divergence',
    name: 'Abnormal Volume Divergence',
    layer: 'Market Microstructure',
    scope: 'Cross-checks volume bursts against scheduled disclosures and earnings calendars.',
    criteria: 'Requires official OHLCV + timestamped event manifest in dataset/.',
  },
  {
    id: 'narrative-drift',
    name: 'Narrative-Filing Consistency',
    layer: 'Semantic Audit',
    scope: 'Compares management commentary against audited quantitative footnote tables.',
    criteria: 'Requires indexed 10-K/10-Q tables and earnings call transcripts.',
  },
  {
    id: 'wash-heuristic',
    name: 'Wash-Signal & Loop Heuristic',
    layer: 'Order-Flow Integrity',
    scope: 'Detects repetitive circular price/volume patterns when granular market records are supplied.',
    criteria: 'Requires official intraday or tick-level dataset records.',
  },
  {
    id: 'provenance-hash',
    name: 'Source Provenance Verification',
    layer: 'Document Integrity',
    scope: 'Validates SHA-256 checksums and canonical filing identifiers before agent ingestion.',
    criteria: 'Active automatically upon local dataset ingestion.',
  },
]

export function ManipulationCenterView() {
  const [selectedModule, setSelectedModule] = useState(null)

  return (
    <div className="space-y-6">
      <div className="border-b border-[#1F242D] pb-5">
        <p className="font-mono text-[11px] tracking-wider text-[#10B981] uppercase">
          Workspace 05 · Signal Integrity
        </p>
        <h1 className="mt-1 text-[20px] font-semibold tracking-tight text-[#ECEFF4]">
          Manipulation Detection &amp; Verification Center
        </h1>
        <p className="mt-1 max-w-2xl text-[13px] text-[#9AA4B2]">
          Adversarial signal-hygiene checks designed to quarantine unverified claims or anomalous market patterns before they enter research synthesis.
        </p>
      </div>

      <section aria-labelledby="integrity-matrix-heading" className="rounded-md border border-[#1F242D] bg-[#11141A]">
        <div className="flex items-center justify-between border-b border-[#1F242D] px-4 py-3">
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 text-[#10B981]" aria-hidden="true" />
            <h2 id="integrity-matrix-heading" className="text-[13px] font-semibold text-[#ECEFF4]">
              Verification Rule Matrix
            </h2>
          </div>
          <span className="font-mono text-[11px] text-[#667085]">
            4 MODULES · STANDBY
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-[12px]">
            <thead>
              <tr className="border-b border-[#1F242D] bg-[#0E1116] font-mono text-[11px] text-[#667085] uppercase">
                <th scope="col" className="px-4 py-2.5 font-medium">Module</th>
                <th scope="col" className="px-4 py-2.5 font-medium">Layer</th>
                <th scope="col" className="px-4 py-2.5 font-medium">Status</th>
                <th scope="col" className="px-4 py-2.5 font-medium text-right">Specification</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1F242D]">
              {VERIFICATION_MODULES.map((mod) => (
                <tr key={mod.id} className="transition-colors hover:bg-[#161A22]/60">
                  <td className="px-4 py-3 font-medium text-[#ECEFF4]">{mod.name}</td>
                  <td className="px-4 py-3 font-mono text-[11px] text-[#9AA4B2]">{mod.layer}</td>
                  <td className="px-4 py-3">
                    <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-amber-400">
                      <span className="h-1.5 w-1.5 rounded-full bg-amber-500" aria-hidden="true" />
                      Standby (No Dataset)
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => setSelectedModule(mod)}
                      className="inline-flex items-center gap-1.5 rounded border border-[#2C3340] bg-[#0E1116] px-2.5 py-1 text-[11px] text-[#ECEFF4] transition-colors hover:border-[#10B981]"
                    >
                      <Eye className="h-3 w-3 text-[#9AA4B2]" aria-hidden="true" />
                      <span>Inspect Spec</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <EmptyStatePanel
        code="VERIFICATION_QUEUE_EMPTY"
        title="No active anomaly alerts or flagged signals"
        description="Alert logs remain empty until official market and document datasets are supplied. SignalGuard AI will never fabricate manipulation warnings or synthetic anomaly scores."
      />

      <Dialog
        open={Boolean(selectedModule)}
        onClose={() => setSelectedModule(null)}
        title={selectedModule?.name || 'Verification Module'}
        subtitle={selectedModule?.layer}
      >
        {selectedModule && (
          <div className="space-y-4 text-[13px] text-[#9AA4B2]">
            <div>
              <p className="font-mono text-[10px] tracking-wider text-[#667085] uppercase">
                Verification Scope
              </p>
              <p className="mt-1 leading-relaxed text-[#ECEFF4]">{selectedModule.scope}</p>
            </div>
            <div>
              <p className="font-mono text-[10px] tracking-wider text-[#667085] uppercase">
                Activation Requirement
              </p>
              <p className="mt-1 leading-relaxed">{selectedModule.criteria}</p>
            </div>
            <div className="flex justify-end border-t border-[#1F242D] pt-3">
              <button
                type="button"
                onClick={() => setSelectedModule(null)}
                className="rounded border border-[#2C3340] bg-[#161A22] px-3.5 py-1.5 text-[12px] font-medium text-[#ECEFF4] hover:border-[#10B981]"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </Dialog>
    </div>
  )
}
