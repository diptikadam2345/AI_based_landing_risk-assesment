import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Activity, MapPin, AlertTriangle, Shield, Cpu, Zap } from 'lucide-react'
import apiService from '../services/api'
import RiskGauge from '../components/RiskGauge'

function MetricCard({ icon: Icon, label, value, sub, color = '#22d3ee', animate = false }) {
  return (
    <div className="glass-card p-5 flex items-center gap-4 hover:border-cyan-400/20 transition-all duration-300">
      <div
        className="w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0"
        style={{ background: `${color}18`, border: `1px solid ${color}33` }}
      >
        <Icon size={20} style={{ color }} />
      </div>
      <div>
        <p className="data-label">{label}</p>
        <p className={`text-2xl font-mono font-bold mt-0.5 ${animate ? 'animate-pulse-slow' : ''}`}
           style={{ color }}>
          {value}
        </p>
        {sub && <p className="text-xs text-slate-500 mt-0.5 font-mono">{sub}</p>}
      </div>
    </div>
  )
}

export default function Dashboard({ analysisData, onLoadDemo, isLoading }) {
  const navigate = useNavigate()

  const stats = analysisData ? {
    areaAnalyzed: '512 × 512 px',
    hazards: (analysisData.hazard_counts?.rocks ?? 0) + (analysisData.hazard_counts?.craters ?? 0),
    safeZones: analysisData.zones?.filter(z => z.risk_score <= 40).length ?? 0,
    overallRisk: analysisData.global_risk_score ?? 0,
    riskLabel: analysisData.global_risk_label ?? '—',
    missionId: analysisData.mission_id ?? '—',
  } : null

  return (
    <div className="relative z-10 max-w-screen-2xl mx-auto px-4 py-8">
      {/* page title */}
      <div className="mb-8">
        <div className="section-header">
          <Activity size={16} className="text-cyan-400" />
          <h2 className="text-xs font-mono text-cyan-400 uppercase tracking-widest">Mission Control Dashboard</h2>
          <div className="section-header-line" />
        </div>
        {stats && (
          <p className="text-xs font-mono text-slate-500">
            Mission ID: <span className="text-cyan-400">{stats.missionId}</span>
          </p>
        )}
      </div>

      {/* metric cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <MetricCard
          icon={MapPin} label="Area Analyzed"
          value={stats ? stats.areaAnalyzed : '—'}
          color="#22d3ee"
        />
        <MetricCard
          icon={AlertTriangle} label="Hazards Detected"
          value={stats ? stats.hazards : '—'}
          sub={stats ? `${analysisData.hazard_counts?.rocks ?? 0} rocks · ${analysisData.hazard_counts?.craters ?? 0} craters` : undefined}
          color="#f97316"
        />
        <MetricCard
          icon={Shield} label="Safe Zones"
          value={stats ? `${stats.safeZones} / ${analysisData.zones?.length ?? 0}` : '—'}
          sub="Risk ≤ 40"
          color="#22c55e"
        />
        <MetricCard
          icon={Zap} label="Overall Risk"
          value={stats ? `${stats.overallRisk}/100` : '—'}
          sub={stats ? stats.riskLabel : undefined}
          color={
            !stats ? '#22d3ee' :
            stats.overallRisk <= 20 ? '#22c55e' :
            stats.overallRisk <= 40 ? '#84cc16' :
            stats.overallRisk <= 60 ? '#f59e0b' :
            stats.overallRisk <= 80 ? '#f97316' : '#ef4444'
          }
          animate={!!stats && stats.overallRisk > 60}
        />
      </div>

      {/* main content */}
      {!analysisData ? (
        /* welcome / no data */
        <div className="glass-card p-10 text-center">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-full
                          border-2 border-cyan-400/30 bg-cyan-400/5 mb-6 animate-float">
            <Cpu size={36} className="text-cyan-400" />
          </div>
          <h3 className="text-xl font-mono font-bold text-white mb-2">No Terrain Loaded</h3>
          <p className="text-slate-400 font-mono text-sm mb-8 max-w-md mx-auto">
            Load demo terrain or upload an image to begin planetary landing risk assessment.
          </p>
          <div className="flex gap-4 justify-center flex-wrap">
            <button
              id="dashboard-load-demo-btn"
              onClick={onLoadDemo}
              disabled={isLoading}
              className="btn-primary text-base px-8 py-3"
            >
              {isLoading ? '⟳ ANALYZING…' : '◉ LOAD DEMO TERRAIN'}
            </button>
            <button
              id="dashboard-go-analyze-btn"
              onClick={() => navigate('/analyze')}
              className="btn-cyber text-base px-8 py-3"
            >
              ↑ UPLOAD IMAGE
            </button>
          </div>
        </div>
      ) : (
        /* quick stats when data available */
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* risk gauge */}
          <div className="glass-card p-6 flex flex-col items-center gap-4">
            <p className="data-label">Global Risk Score</p>
            <RiskGauge score={analysisData.global_risk_score} size={160} label="Landing Risk" />
            <div className="w-full pt-4 border-t border-white/10">
              <p className="data-label mb-3">Risk Factors</p>
              {[
                { label: 'Slope', value: analysisData.global_features?.slope ?? 0, max: 45, unit: '°', weight: '30%' },
                { label: 'Roughness', value: (analysisData.global_features?.roughness ?? 0) * 100, max: 100, unit: '%', weight: '25%' },
                { label: 'Rock Density', value: (analysisData.global_features?.rock_density ?? 0) * 100, max: 100, unit: '%', weight: '20%' },
                { label: 'Crater Density', value: (analysisData.global_features?.crater_density ?? 0) * 100, max: 100, unit: '%', weight: '15%' },
              ].map(({ label, value, max, unit, weight }) => (
                <div key={label} className="mb-2">
                  <div className="flex justify-between mb-1">
                    <span className="text-xs font-mono text-slate-400">{label} <span className="text-slate-600">({weight})</span></span>
                    <span className="text-xs font-mono text-slate-300">{value.toFixed(1)}{unit}</span>
                  </div>
                  <div className="risk-bar">
                    <div
                      className="risk-bar-fill"
                      style={{
                        width: `${Math.min(100, (value / max) * 100)}%`,
                        background: `linear-gradient(90deg, #22d3ee, ${
                          value / max < 0.4 ? '#22c55e' :
                          value / max < 0.6 ? '#f59e0b' : '#ef4444'
                        })`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* recommended zone quick info */}
          <div className="glass-card p-6 recommended-pulse">
            <p className="data-label mb-4">Recommended Landing Zone</p>
            {analysisData.recommended_zone && (
              <>
                <div className="text-center mb-4">
                  <p className="text-4xl font-mono font-bold text-green-400">
                    {analysisData.recommended_zone.label}
                  </p>
                  <p className="text-sm font-mono text-slate-400 mt-1">
                    {analysisData.recommended_zone.status}
                  </p>
                </div>
                <div className="space-y-2">
                  {[
                    { label: 'Risk Score',   value: `${analysisData.recommended_zone.risk_score}/100` },
                    { label: 'Suitability',  value: `${analysisData.recommended_zone.suitability}%` },
                    { label: 'Slope',        value: `${analysisData.recommended_zone.slope.toFixed(1)}°` },
                    { label: 'Stability',    value: `${(analysisData.recommended_zone.surface_stability * 100).toFixed(0)}%` },
                  ].map(({ label, value }) => (
                    <div key={label} className="flex justify-between items-center py-1.5 border-b border-white/5">
                      <span className="text-xs font-mono text-slate-400">{label}</span>
                      <span className="text-sm font-mono font-semibold text-green-400">{value}</span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>

          {/* model metrics */}
          <div className="glass-card p-6">
            <p className="data-label mb-1">ML Model Metrics</p>
            <p className="text-xs text-amber-400/80 font-mono mb-4">Prototype evaluation on synthetic data</p>
            {analysisData.model_metrics?.regressor ? (
              <div className="space-y-3">
                {[
                  { label: 'R² Score',   value: analysisData.model_metrics.regressor.r2?.toFixed(4) },
                  { label: 'MAE',        value: analysisData.model_metrics.regressor.mae?.toFixed(4) },
                  { label: 'RMSE',       value: analysisData.model_metrics.regressor.rmse?.toFixed(4) },
                  { label: 'CV R²',      value: `${analysisData.model_metrics.regressor.cv_r2_mean?.toFixed(4)} ± ${analysisData.model_metrics.regressor.cv_r2_std?.toFixed(4)}` },
                  { label: 'Classifier', value: `${((analysisData.model_metrics.classifier?.accuracy ?? 0) * 100).toFixed(1)}% acc` },
                ].map(({ label, value }) => (
                  <div key={label} className="flex justify-between">
                    <span className="text-xs font-mono text-slate-400">{label}</span>
                    <span className="text-xs font-mono text-cyan-400">{value}</span>
                  </div>
                ))}
                <div className="pt-3 border-t border-white/10">
                  <p className="data-label mb-2">Feature Importance</p>
                  {Object.entries(analysisData.model_metrics.feature_importance ?? {})
                    .sort(([,a],[,b]) => b - a)
                    .slice(0, 5)
                    .map(([k, v]) => (
                      <div key={k} className="mb-1.5">
                        <div className="flex justify-between mb-0.5">
                          <span className="text-xs font-mono text-slate-500">{k}</span>
                          <span className="text-xs font-mono text-slate-400">{(v * 100).toFixed(1)}%</span>
                        </div>
                        <div className="risk-bar" style={{ height: '4px' }}>
                          <div className="risk-bar-fill" style={{ width: `${v * 100}%`, background: '#22d3ee' }} />
                        </div>
                      </div>
                    ))}
                </div>
              </div>
            ) : (
              <p className="text-sm text-slate-500 font-mono">No model metrics available</p>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
