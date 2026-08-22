import { useState } from 'react'
import { BarChart2, ChevronDown, ChevronUp, Star } from 'lucide-react'
import { ZoneComparisonChart, RiskDistributionPie } from '../components/Charts'

const RISK_COLORS = {
  safe:     '#22c55e',
  low:      '#84cc16',
  moderate: '#f59e0b',
  high:     '#f97316',
  critical: '#ef4444',
}

function ZoneCard({ zone, isRecommended, rank }) {
  const [expanded, setExpanded] = useState(false)
  const color = RISK_COLORS[zone.color_status] || '#888'

  return (
    <div
      className={`glass-card border transition-all duration-300
                  ${isRecommended ? 'recommended-pulse' : 'hover:border-white/20'}`}
      style={{ borderColor: isRecommended ? 'rgba(34,197,94,0.3)' : undefined }}
    >
      <div
        className="p-4 flex items-center gap-4 cursor-pointer"
        onClick={() => setExpanded(p => !p)}
      >
        {/* rank */}
        <div
          className="w-10 h-10 rounded-full flex items-center justify-center text-sm font-mono font-bold flex-shrink-0"
          style={{ background: `${color}18`, border: `2px solid ${color}50`, color }}
        >
          {rank}
        </div>

        {/* info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <p className="font-mono font-bold text-white">{zone.label}</p>
            {isRecommended && (
              <span className="flex items-center gap-1 text-xs font-mono text-green-400">
                <Star size={10} fill="currentColor" /> RECOMMENDED
              </span>
            )}
          </div>
          <p className="text-xs font-mono" style={{ color }}>{zone.status}</p>
        </div>

        {/* scores */}
        <div className="hidden md:flex items-center gap-6">
          <div className="text-right">
            <p className="text-xs text-slate-500 font-mono">Risk</p>
            <p className="font-mono font-bold" style={{ color }}>{zone.risk_score}/100</p>
          </div>
          <div className="text-right">
            <p className="text-xs text-slate-500 font-mono">Suitability</p>
            <p className="font-mono font-bold text-slate-200">{zone.suitability}%</p>
          </div>
        </div>

        {/* expand toggle */}
        <button
          id={`expand-zone-${zone.id}`}
          className="text-slate-500 hover:text-slate-300 ml-2"
          onClick={(e) => { e.stopPropagation(); setExpanded(p => !p) }}
        >
          {expanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
        </button>
      </div>

      {expanded && (
        <div className="px-4 pb-4 border-t border-white/10 pt-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {[
              { label: 'Slope',        value: `${zone.slope.toFixed(1)}°` },
              { label: 'Roughness',    value: `${(zone.roughness * 100).toFixed(0)}%` },
              { label: 'Rock Density', value: `${(zone.rock_density * 100).toFixed(0)}%` },
              { label: 'Crater Density', value: `${(zone.crater_density * 100).toFixed(0)}%` },
              { label: 'Stability',    value: `${(zone.surface_stability * 100).toFixed(0)}%` },
              { label: 'Position',     value: `(${zone.center_x}, ${zone.center_y})` },
              { label: 'Risk Score',   value: `${zone.risk_score}/100` },
              { label: 'Suitability',  value: `${zone.suitability}%` },
            ].map(({ label, value }) => (
              <div key={label} className="rounded-lg p-2.5 bg-white/5">
                <p className="text-xs font-mono text-slate-500">{label}</p>
                <p className="text-sm font-mono font-semibold text-slate-200 mt-0.5">{value}</p>
              </div>
            ))}
          </div>

          {/* mini risk bar */}
          <div className="mt-3">
            <div className="flex justify-between mb-1">
              <span className="text-xs font-mono text-slate-400">Risk Level</span>
              <span className="text-xs font-mono" style={{ color }}>{zone.risk_score}/100</span>
            </div>
            <div className="risk-bar">
              <div
                className="risk-bar-fill"
                style={{ width: `${zone.risk_score}%`, background: `linear-gradient(90deg, ${color}88, ${color})` }}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default function ZonesPage({ analysisData }) {
  if (!analysisData) {
    return (
      <div className="relative z-10 max-w-screen-2xl mx-auto px-4 py-8">
        <div className="glass-card p-16 text-center">
          <BarChart2 size={40} className="mx-auto mb-4 text-slate-600" />
          <p className="font-mono text-slate-400">No analysis data. Go to Analyze to load terrain.</p>
        </div>
      </div>
    )
  }

  const { zones, recommended_zone } = analysisData

  return (
    <div className="relative z-10 max-w-screen-2xl mx-auto px-4 py-8">
      <div className="section-header mb-6">
        <BarChart2 size={16} className="text-cyan-400" />
        <h2 className="text-xs font-mono text-cyan-400 uppercase tracking-widest">Landing Zones</h2>
        <div className="section-header-line" />
      </div>

      {/* summary stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        {[
          { label: 'Total Zones',   value: zones.length, color: '#22d3ee' },
          { label: 'Safe Zones (≤40)', value: zones.filter(z => z.risk_score <= 40).length, color: '#22c55e' },
          { label: 'High Risk (>60)',  value: zones.filter(z => z.risk_score > 60).length, color: '#f97316' },
          { label: 'Best Score',       value: `${zones[0]?.risk_score ?? 0}/100`, color: '#22c55e' },
        ].map(({ label, value, color }) => (
          <div key={label} className="glass-card p-4 text-center">
            <p className="text-2xl font-mono font-bold" style={{ color }}>{value}</p>
            <p className="text-xs font-mono text-slate-400 mt-1">{label}</p>
          </div>
        ))}
      </div>

      {/* charts */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        <ZoneComparisonChart zones={zones} />
        <RiskDistributionPie zones={zones} />
      </div>

      {/* zone cards */}
      <div className="space-y-3">
        {zones.map((zone, i) => (
          <ZoneCard
            key={zone.id}
            zone={zone}
            isRecommended={zone.id === recommended_zone?.id}
            rank={i + 1}
          />
        ))}
      </div>
    </div>
  )
}
