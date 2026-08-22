import {
  RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis,
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell,
  PieChart, Pie, Legend,
} from 'recharts'

const RISK_COLORS = {
  safe:     '#22c55e',
  low:      '#84cc16',
  moderate: '#f59e0b',
  high:     '#f97316',
  critical: '#ef4444',
}

function getRiskColor(score) {
  if (score <= 20) return RISK_COLORS.safe
  if (score <= 40) return RISK_COLORS.low
  if (score <= 60) return RISK_COLORS.moderate
  if (score <= 80) return RISK_COLORS.high
  return RISK_COLORS.critical
}

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  return (
    <div className="glass-card px-3 py-2 text-xs font-mono border border-white/10">
      <p className="text-slate-300 mb-1">{label}</p>
      {payload.map((p, i) => (
        <p key={i} style={{ color: p.color || p.fill }}>
          {p.name}: {typeof p.value === 'number' ? p.value.toFixed(1) : p.value}
        </p>
      ))}
    </div>
  )
}

/* ── Risk Factor Breakdown (Radar) ───────────────────────────────────────── */
export function RiskFactorRadar({ features }) {
  if (!features) return null

  const data = [
    { subject: 'Slope',      value: Math.min(100, (features.slope / 45) * 100) },
    { subject: 'Roughness',  value: features.roughness * 100 },
    { subject: 'Rocks',      value: features.rock_density * 100 },
    { subject: 'Craters',    value: features.crater_density * 100 },
    { subject: 'Variance',   value: features.surface_variance * 100 },
    { subject: 'Texture',    value: features.texture_score * 100 },
  ]

  return (
    <div className="glass-card p-4">
      <p className="text-xs font-mono text-slate-400 uppercase tracking-widest mb-3">Risk Factor Breakdown</p>
      <ResponsiveContainer width="100%" height={220}>
        <RadarChart data={data} margin={{ top: 10, right: 20, bottom: 10, left: 20 }}>
          <PolarGrid stroke="rgba(255,255,255,0.08)" />
          <PolarAngleAxis dataKey="subject" tick={{ fill: '#94a3b8', fontSize: 11, fontFamily: 'JetBrains Mono' }} />
          <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} axisLine={false} />
          <Radar name="Risk" dataKey="value" stroke="#22d3ee" fill="#22d3ee" fillOpacity={0.15} strokeWidth={2} />
        </RadarChart>
      </ResponsiveContainer>
    </div>
  )
}

/* ── Zone Comparison (Bar) ───────────────────────────────────────────────── */
export function ZoneComparisonChart({ zones }) {
  if (!zones?.length) return null

  const data = zones.slice(0, 12).map(z => ({
    name: z.label.replace('ZONE ', ''),
    risk: z.risk_score,
    suit: z.suitability,
  }))

  return (
    <div className="glass-card p-4">
      <p className="text-xs font-mono text-slate-400 uppercase tracking-widest mb-3">Zone Risk Comparison</p>
      <ResponsiveContainer width="100%" height={200}>
        <BarChart data={data} margin={{ top: 5, right: 5, bottom: 5, left: -10 }}>
          <XAxis dataKey="name" tick={{ fill: '#64748b', fontSize: 10, fontFamily: 'JetBrains Mono' }} />
          <YAxis domain={[0, 100]} tick={{ fill: '#64748b', fontSize: 10 }} />
          <Tooltip content={<CustomTooltip />} />
          <Bar dataKey="risk" name="Risk Score" radius={[3, 3, 0, 0]}>
            {data.map((entry, idx) => (
              <Cell key={idx} fill={getRiskColor(entry.risk)} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}

/* ── Risk Distribution (Pie) ─────────────────────────────────────────────── */
export function RiskDistributionPie({ zones }) {
  if (!zones?.length) return null

  const counts = { safe: 0, low: 0, moderate: 0, high: 0, critical: 0 }
  zones.forEach(z => {
    if (z.risk_score <= 20)      counts.safe++
    else if (z.risk_score <= 40) counts.low++
    else if (z.risk_score <= 60) counts.moderate++
    else if (z.risk_score <= 80) counts.high++
    else                          counts.critical++
  })

  const data = Object.entries(counts)
    .filter(([, v]) => v > 0)
    .map(([k, v]) => ({ name: k.charAt(0).toUpperCase() + k.slice(1), value: v, color: RISK_COLORS[k] }))

  return (
    <div className="glass-card p-4">
      <p className="text-xs font-mono text-slate-400 uppercase tracking-widest mb-3">Risk Distribution</p>
      <ResponsiveContainer width="100%" height={200}>
        <PieChart>
          <Pie
            data={data} cx="50%" cy="50%"
            innerRadius={50} outerRadius={75}
            paddingAngle={3} dataKey="value"
          >
            {data.map((entry, idx) => (
              <Cell key={idx} fill={entry.color} />
            ))}
          </Pie>
          <Tooltip content={<CustomTooltip />} />
          <Legend
            formatter={(v) => <span style={{ color: '#94a3b8', fontSize: 11, fontFamily: 'JetBrains Mono' }}>{v}</span>}
          />
        </PieChart>
      </ResponsiveContainer>
    </div>
  )
}
