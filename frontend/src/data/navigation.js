export const NAV_SECTIONS = [
  {
    id: 'desk',
    label: 'Research Desk',
    items: [
      {
        id: 'research',
        label: 'Company Research',
        shortLabel: 'Research',
        shortcut: '1',
        description: 'Entity research workspace and multi-stage signal orchestration.',
      },
      {
        id: 'debate',
        label: 'Agent Debate',
        shortLabel: 'Debate',
        shortcut: '2',
        description: 'Interactive Bull, Bear, Risk, and Judge agent deliberation.',
      },
      {
        id: 'forecasts',
        label: 'Probability Forecasts',
        shortLabel: 'Forecasts',
        shortcut: '3',
        description: 'Calibrated horizon distributions and Brier score diagnostics.',
      },
      {
        id: 'evidence',
        label: 'Evidence Explorer',
        shortLabel: 'Evidence',
        shortcut: '4',
        description: 'Document-level and passage-level citation verification.',
      },
    ],
  },
  {
    id: 'verification',
    label: 'Integrity & Risk',
    items: [
      {
        id: 'manipulation',
        label: 'Manipulation Center',
        shortLabel: 'Integrity',
        shortcut: '5',
        description: 'Signal provenance checks and anomaly verification rules.',
      },
      {
        id: 'portfolio',
        label: 'Paper Portfolio',
        shortLabel: 'Portfolio',
        shortcut: '6',
        description: 'Risk-managed paper allocation guardrails (non-execution).',
      },
      {
        id: 'simulator',
        label: 'Shock Simulator',
        shortLabel: 'Simulator',
        shortcut: '7',
        description: 'Live market shock scenario parameter workbench.',
      },
    ],
  },
  {
    id: 'system',
    label: 'System',
    items: [
      {
        id: 'settings',
        label: 'Settings & Info',
        shortLabel: 'Settings',
        shortcut: '8',
        description: 'Backend health telemetry, architecture, and risk disclosures.',
      },
    ],
  },
]

export const ALL_VIEWS = NAV_SECTIONS.flatMap((section) => section.items)

export function getViewMeta(viewId) {
  return ALL_VIEWS.find((item) => item.id === viewId) || ALL_VIEWS[0]
}
