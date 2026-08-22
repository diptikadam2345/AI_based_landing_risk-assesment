import { FileText, Download, CheckCircle, AlertTriangle, Shield } from 'lucide-react'

function getRiskColor(score) {
  if (score <= 20) return '#22c55e'
  if (score <= 40) return '#84cc16'
  if (score <= 60) return '#f59e0b'
  if (score <= 80) return '#f97316'
  return '#ef4444'
}

export default function ReportPage({ analysisData }) {
  if (!analysisData) {
    return (
      <div className="relative z-10 max-w-screen-2xl mx-auto px-4 py-8">
        <div className="glass-card p-16 text-center">
          <FileText size={40} className="mx-auto mb-4 text-slate-600" />
          <p className="font-mono text-slate-400">No analysis data. Run an analysis first.</p>
        </div>
      </div>
    )
  }

  const {
    analysis_id, mission_id, timestamp,
    global_risk_score, global_risk_label, landing_suitability,
    global_features, hazard_counts, zones, recommended_zone,
    model_metrics, ml_prediction,
  } = analysisData

  const downloadReport = () => {
    const report = {
      report_title: 'AI Landing Risk Assessment Report',
      mission_id,
      analysis_id,
      timestamp,
      analysis_status: 'COMPLETE',
      terrain_statistics: global_features,
      hazards: hazard_counts,
      overall_risk: {
        score: global_risk_score,
        label: global_risk_label,
      },
      landing_suitability,
      recommended_zone: {
        label: recommended_zone?.label,
        risk_score: recommended_zone?.risk_score,
        suitability: recommended_zone?.suitability,
        status: recommended_zone?.status,
      },
      all_zones: zones?.map(z => ({
        label: z.label,
        risk_score: z.risk_score,
        suitability: z.suitability,
        status: z.status,
      })),
      ml_prediction,
      model_metrics,
      disclaimer:
        'This is a research/academic prototype for landing decision support and is not intended for real spacecraft navigation or mission-critical autonomous landing.',
    }

    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${mission_id ?? 'landing_report'}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  const riskColor = getRiskColor(global_risk_score)
  const zone = recommended_zone

  const Section = ({ title, icon: Icon, children }) => (
    <div className="glass-card p-5 mb-4">
      <div className="flex items-center gap-2 mb-4 pb-3 border-b border-white/10">
        <Icon size={16} className="text-cyan-400" />
        <p className="font-mono font-bold text-white uppercase tracking-wide text-sm">{title}</p>
      </div>
      {children}
    </div>
  )

  const Row = ({ label, value, color }) => (
    <div className="flex justify-between items-center py-2 border-b border-white/5">
      <span className="text-xs font-mono text-slate-400">{label}</span>
      <span className="text-sm font-mono font-semibold" style={{ color: color || '#e2e8f0' }}>{value}</span>
    </div>
  )

  return (
    <div className="relative z-10 max-w-screen-2xl mx-auto px-4 py-8">
      {/* header */}
      <div className="flex items-center justify-between mb-6">
        <div className="section-header flex-1">
          <FileText size={16} className="text-cyan-400" />
          <h2 className="text-xs font-mono text-cyan-400 uppercase tracking-widest">Mission Report</h2>
          <div className="section-header-line" />
        </div>
        <button
          id="download-report-btn"
          onClick={downloadReport}
          className="btn-primary flex items-center gap-2 ml-6"
        >
          <Download size={14} />
          DOWNLOAD REPORT
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* mission info */}
        <Section title="Mission Information" icon={FileText}>
          <Row label="Mission ID"       value={mission_id ?? '—'} color="#22d3ee" />
          <Row label="Analysis ID"      value={analysis_id?.slice(0, 16) + '…'} />
          <Row label="Timestamp"        value={timestamp ? new Date(timestamp).toLocaleString() : '—'} />
          <Row label="Analysis Status"  value="COMPLETE" color="#22c55e" />
        </Section>

        {/* overall risk */}
        <Section title="Overall Risk Assessment" icon={AlertTriangle}>
          <Row label="Risk Score"        value={`${global_risk_score}/100`} color={riskColor} />
          <Row label="Risk Level"        value={global_risk_label}          color={riskColor} />
          <Row label="Landing Suitability" value={`${landing_suitability}%`} color="#22c55e" />
          <Row label="Rocks Detected"    value={hazard_counts?.rocks ?? 0} />
          <Row label="Craters Detected"  value={hazard_counts?.craters ?? 0} />
        </Section>

        {/* terrain stats */}
        <Section title="Terrain Statistics" icon={Shield}>
          {global_features && Object.entries({
            Slope:            `${global_features.slope.toFixed(2)}°`,
            Roughness:        `${(global_features.roughness * 100).toFixed(1)}%`,
            'Rock Density':   `${(global_features.rock_density * 100).toFixed(1)}%`,
            'Crater Density': `${(global_features.crater_density * 100).toFixed(1)}%`,
            'Surface Variance': `${(global_features.surface_variance * 100).toFixed(1)}%`,
            'Surface Stability': `${(global_features.surface_stability * 100).toFixed(1)}%`,
            'Elev. Variation': `${global_features.elevation_variation.toFixed(1)} m`,
          }).map(([k, v]) => <Row key={k} label={k} value={v} />)}
        </Section>

        {/* recommended zone */}
        <Section title="Recommended Landing Zone" icon={CheckCircle}>
          {zone && (
            <>
              <Row label="Zone"         value={zone.label}           color="#22c55e" />
              <Row label="Risk Score"   value={`${zone.risk_score}/100`} color={getRiskColor(zone.risk_score)} />
              <Row label="Suitability"  value={`${zone.suitability}%`} />
              <Row label="Status"       value={zone.status}          color="#22c55e" />
              <Row label="Slope"        value={`${zone.slope.toFixed(1)}°`} />
              <Row label="Stability"    value={`${(zone.surface_stability * 100).toFixed(0)}%`} />
            </>
          )}
          {/* AI explanation */}
          <div className="mt-4 p-3 rounded-lg bg-green-500/10 border border-green-500/20">
            <p className="text-xs font-mono text-green-400 mb-2">AI EXPLANATION</p>
            <p className="text-xs font-mono text-slate-300 leading-relaxed">
              Zone {zone?.label} was selected as the optimal landing site due to its combination
              of low risk score ({zone?.risk_score}/100), high surface stability, and minimal hazard density.
              The terrain analysis indicates favorable conditions for a safe landing with suitability
              of {zone?.suitability}%.
            </p>
          </div>
        </Section>

        {/* ML metrics */}
        {model_metrics?.regressor && (
          <Section title="ML Model Performance" icon={FileText}>
            <div className="mb-2 px-2 py-1 rounded bg-amber-500/10 border border-amber-500/20">
              <p className="text-xs font-mono text-amber-400">⚠ Prototype evaluation on synthetic data</p>
            </div>
            <Row label="R² Score (Regressor)" value={model_metrics.regressor.r2} />
            <Row label="MAE"                  value={model_metrics.regressor.mae} />
            <Row label="RMSE"                 value={model_metrics.regressor.rmse} />
            <Row label="CV R² (5-fold)"       value={`${model_metrics.regressor.cv_r2_mean} ± ${model_metrics.regressor.cv_r2_std}`} />
            <Row label="Classifier Accuracy"  value={`${((model_metrics.classifier?.accuracy ?? 0) * 100).toFixed(1)}%`} />
            <Row label="Training Samples"     value={model_metrics.training_samples} />
          </Section>
        )}

        {/* zones summary */}
        <Section title="All Landing Zones Summary" icon={Shield}>
          <div className="max-h-64 overflow-y-auto space-y-1">
            {zones?.map((z, i) => (
              <div key={z.id} className="flex items-center justify-between py-1.5">
                <span className="text-xs font-mono text-slate-400">{i + 1}. {z.label}</span>
                <span className="text-xs font-mono" style={{ color: getRiskColor(z.risk_score) }}>
                  {z.risk_score}/100 · {z.status}
                </span>
              </div>
            ))}
          </div>
        </Section>
      </div>

      {/* disclaimer */}
      <div className="mt-6 p-4 rounded-xl border border-amber-500/20 bg-amber-500/5">
        <p className="text-xs font-mono text-amber-400/80 leading-relaxed">
          ⚠ DISCLAIMER: This is a research/academic prototype for landing decision support and is not
          intended for real spacecraft navigation or mission-critical autonomous landing.
        </p>
      </div>
    </div>
  )
}
