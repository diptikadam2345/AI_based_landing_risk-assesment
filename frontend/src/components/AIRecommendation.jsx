import { CheckCircle, XCircle, AlertTriangle, TrendingUp } from 'lucide-react'

const REASON_ICONS = {
  good: CheckCircle,
  bad:  XCircle,
  warn: AlertTriangle,
}

function getRiskColor(score) {
  if (score <= 20) return '#22c55e'
  if (score <= 40) return '#84cc16'
  if (score <= 60) return '#f59e0b'
  if (score <= 80) return '#f97316'
  return '#ef4444'
}

function getRiskLabel(score) {
  if (score <= 20) return 'VERY LOW'
  if (score <= 40) return 'LOW'
  if (score <= 60) return 'MODERATE'
  if (score <= 80) return 'HIGH'
  return 'CRITICAL'
}

function buildReasons(zone) {
  const reasons = []
  if (!zone) return reasons

  if (zone.slope < 8)        reasons.push({ type: 'good', text: 'Low slope angle' })
  else if (zone.slope > 25)  reasons.push({ type: 'bad',  text: 'Steep slope detected' })
  else                       reasons.push({ type: 'warn', text: 'Moderate slope' })

  if (zone.rock_density < 0.2)       reasons.push({ type: 'good', text: 'Low rock density' })
  else if (zone.rock_density > 0.5)  reasons.push({ type: 'bad',  text: 'High rock density' })

  if (zone.crater_density < 0.15)      reasons.push({ type: 'good', text: 'Few craters detected' })
  else if (zone.crater_density > 0.4)  reasons.push({ type: 'bad',  text: 'Multiple craters present' })

  if (zone.roughness < 0.25)      reasons.push({ type: 'good', text: 'Smooth terrain surface' })
  else if (zone.roughness > 0.55) reasons.push({ type: 'bad',  text: 'Rough terrain detected' })

  if (zone.surface_stability > 0.75)       reasons.push({ type: 'good', text: 'High surface stability' })
  else if (zone.surface_stability < 0.4)   reasons.push({ type: 'bad',  text: 'Low surface stability' })

  return reasons
}

export default function AIRecommendation({ data }) {
  if (!data) return null

  const zone = data.recommended_zone
  const riskScore = zone?.risk_score ?? 0
  const suitability = zone?.suitability ?? 0
  const riskColor = getRiskColor(riskScore)
  const reasons = buildReasons(zone)

  const condition =
    riskScore <= 20 ? 'FAVORABLE' :
    riskScore <= 40 ? 'ACCEPTABLE' :
    riskScore <= 60 ? 'MARGINAL' :
    riskScore <= 80 ? 'UNFAVORABLE' :
                      'CRITICAL'

  const conditionColor =
    condition === 'FAVORABLE'   ? '#22c55e' :
    condition === 'ACCEPTABLE'  ? '#84cc16' :
    condition === 'MARGINAL'    ? '#f59e0b' :
    condition === 'UNFAVORABLE' ? '#f97316' :
                                  '#ef4444'

  return (
    <div className="glass-card p-5 border recommended-pulse"
         style={{ borderColor: 'rgba(34,197,94,0.3)' }}>
      {/* header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-cyan-400/10 border border-cyan-400/30 flex items-center justify-center">
            <TrendingUp size={16} className="text-cyan-400" />
          </div>
          <div>
            <p className="text-xs font-mono text-slate-400 tracking-widest">AI MISSION RECOMMENDATION</p>
            <p className="text-sm font-mono font-bold text-white">Landing Analysis Complete</p>
          </div>
        </div>
        <span
          className="px-3 py-1 rounded-full text-xs font-mono font-bold tracking-widest border"
          style={{ color: conditionColor, borderColor: `${conditionColor}50`, background: `${conditionColor}15` }}
        >
          {condition}
        </span>
      </div>

      {/* condition banner */}
      <div
        className="rounded-lg p-3 mb-4 border"
        style={{ background: `${conditionColor}0f`, borderColor: `${conditionColor}30` }}
      >
        <p className="font-mono text-sm font-semibold" style={{ color: conditionColor }}>
          LANDING CONDITION: {condition}
        </p>
      </div>

      {/* recommended zone */}
      {zone && (
        <div className="grid grid-cols-2 gap-3 mb-4">
          <div className="rounded-lg p-3 bg-white/5 border border-white/10">
            <p className="data-label mb-1">Recommended Zone</p>
            <p className="text-lg font-mono font-bold text-white">{zone.label}</p>
          </div>
          <div className="rounded-lg p-3 bg-white/5 border border-white/10">
            <p className="data-label mb-1">Suitability</p>
            <p className="text-lg font-mono font-bold" style={{ color: riskColor }}>
              {suitability}%
            </p>
          </div>
          <div className="rounded-lg p-3 bg-white/5 border border-white/10">
            <p className="data-label mb-1">Risk Score</p>
            <p className="text-lg font-mono font-bold" style={{ color: riskColor }}>
              {riskScore}/100
            </p>
          </div>
          <div className="rounded-lg p-3 bg-white/5 border border-white/10">
            <p className="data-label mb-1">Risk Level</p>
            <p className="text-lg font-mono font-bold" style={{ color: riskColor }}>
              {getRiskLabel(riskScore)}
            </p>
          </div>
        </div>
      )}

      {/* reasons */}
      <div>
        <p className="data-label mb-2">WHY THIS ZONE?</p>
        <div className="space-y-2">
          {reasons.map((r, i) => {
            const Icon = REASON_ICONS[r.type]
            const col = r.type === 'good' ? '#22c55e' : r.type === 'bad' ? '#ef4444' : '#f59e0b'
            return (
              <div key={i} className="flex items-center gap-2">
                <Icon size={14} style={{ color: col, flexShrink: 0 }} />
                <span className="text-sm font-mono text-slate-300">{r.text}</span>
              </div>
            )
          })}
        </div>
      </div>

      {/* ML prediction */}
      {data.ml_prediction && !data.ml_prediction.error && (
        <div className="mt-4 pt-4 border-t border-white/10">
          <p className="data-label mb-2">ML MODEL PREDICTION</p>
          <div className="flex gap-4">
            <div>
              <p className="text-xs text-slate-500">Predicted Risk</p>
              <p className="font-mono font-bold" style={{ color: riskColor }}>
                {data.ml_prediction.predicted_risk}/100
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Confidence</p>
              <p className="font-mono font-bold text-slate-200">
                {(data.ml_prediction.confidence * 100).toFixed(1)}%
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Class</p>
              <p className="font-mono font-bold text-cyan-400 text-xs">
                {data.ml_prediction.predicted_class?.replace('_', ' ')}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
