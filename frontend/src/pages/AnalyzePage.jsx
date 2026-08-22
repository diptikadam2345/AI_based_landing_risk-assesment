import { useState, useCallback } from 'react'
import { Upload, Satellite, AlertCircle, CheckCircle } from 'lucide-react'
import TerrainViewer from '../components/TerrainViewer'
import AIRecommendation from '../components/AIRecommendation'
import { RiskFactorRadar, ZoneComparisonChart, RiskDistributionPie } from '../components/Charts'

export default function AnalyzePage({ analysisData, onLoadDemo, onFileAnalyze, isLoading, error }) {
  const [dragging, setDragging] = useState(false)
  const [selectedZone, setSelectedZone] = useState(null)

  const handleDrop = useCallback((e) => {
    e.preventDefault()
    setDragging(false)
    const file = e.dataTransfer.files[0]
    if (file && /\.(png|jpe?g)$/i.test(file.name)) onFileAnalyze(file)
  }, [onFileAnalyze])

  const handleFileInput = (e) => {
    const file = e.target.files[0]
    if (file) onFileAnalyze(file)
  }

  return (
    <div className="relative z-10 max-w-screen-2xl mx-auto px-4 py-8">
      {/* page header */}
      <div className="section-header mb-6">
        <Satellite size={16} className="text-cyan-400" />
        <h2 className="text-xs font-mono text-cyan-400 uppercase tracking-widest">Terrain Analysis</h2>
        <div className="section-header-line" />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* left column – input + viewer */}
        <div className="xl:col-span-2 space-y-6">
          {/* input area */}
          <div className="glass-card p-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* upload zone */}
              <div
                id="upload-drop-zone"
                onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
                onDragLeave={() => setDragging(false)}
                onDrop={handleDrop}
                className={`relative border-2 border-dashed rounded-xl p-8 text-center transition-all duration-200 cursor-pointer
                            ${dragging
                              ? 'border-cyan-400 bg-cyan-400/10'
                              : 'border-white/20 bg-white/5 hover:border-cyan-400/40 hover:bg-cyan-400/5'}`}
              >
                <input
                  id="terrain-file-input"
                  type="file"
                  accept=".png,.jpg,.jpeg"
                  onChange={handleFileInput}
                  className="absolute inset-0 opacity-0 cursor-pointer"
                />
                <Upload size={28} className="mx-auto mb-3 text-cyan-400/60" />
                <p className="font-mono text-sm text-slate-300 font-semibold">Upload Terrain Image</p>
                <p className="font-mono text-xs text-slate-500 mt-1">PNG / JPG / JPEG</p>
                <p className="font-mono text-xs text-slate-600 mt-1">Drag & drop or click</p>
              </div>

              {/* demo button */}
              <div className="flex flex-col items-center justify-center gap-4 p-6 rounded-xl border border-white/10 bg-white/5">
                <div className="text-center">
                  <p className="font-mono text-sm font-semibold text-white mb-1">LOAD DEMO TERRAIN</p>
                  <p className="font-mono text-xs text-slate-500">Synthetic lunar/Mars terrain with craters, rocks, smooth areas</p>
                </div>
                <button
                  id="analyze-load-demo-btn"
                  onClick={onLoadDemo}
                  disabled={isLoading}
                  className="btn-primary w-full py-3 text-sm"
                >
                  {isLoading ? (
                    <span className="flex items-center justify-center gap-2">
                      <span className="w-4 h-4 rounded-full border-2 border-white/20 border-t-cyan-400 animate-spin" />
                      ANALYZING…
                    </span>
                  ) : '◉ LOAD DEMO TERRAIN'}
                </button>
              </div>
            </div>

            {/* error */}
            {error && (
              <div className="mt-4 flex items-center gap-2 px-4 py-3 rounded-lg bg-red-500/10 border border-red-500/30">
                <AlertCircle size={16} className="text-red-400" />
                <p className="text-sm font-mono text-red-300">{error}</p>
              </div>
            )}

            {/* success */}
            {analysisData && !isLoading && (
              <div className="mt-4 flex items-center gap-2 px-4 py-3 rounded-lg bg-green-500/10 border border-green-500/30">
                <CheckCircle size={16} className="text-green-400" />
                <p className="text-sm font-mono text-green-300">
                  Analysis complete · Mission {analysisData.mission_id}
                </p>
              </div>
            )}
          </div>

          {/* terrain viewer */}
          {analysisData && (
            <TerrainViewer
              data={analysisData}
              onZoneClick={setSelectedZone}
            />
          )}

          {/* selected zone detail */}
          {selectedZone && (
            <div className="glass-card p-5 border border-cyan-400/20">
              <div className="flex items-center justify-between mb-4">
                <p className="font-mono font-bold text-cyan-400">{selectedZone.label} — Details</p>
                <button
                  id="close-zone-detail-btn"
                  onClick={() => setSelectedZone(null)}
                  className="text-slate-500 hover:text-slate-300 font-mono text-xs"
                >✕ CLOSE</button>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {[
                  { label: 'Risk Score',   val: `${selectedZone.risk_score}/100` },
                  { label: 'Suitability',  val: `${selectedZone.suitability}%` },
                  { label: 'Slope',        val: `${selectedZone.slope.toFixed(1)}°` },
                  { label: 'Roughness',    val: `${(selectedZone.roughness * 100).toFixed(0)}%` },
                  { label: 'Rock Density', val: `${(selectedZone.rock_density * 100).toFixed(0)}%` },
                  { label: 'Crater Density', val: `${(selectedZone.crater_density * 100).toFixed(0)}%` },
                  { label: 'Stability',    val: `${(selectedZone.surface_stability * 100).toFixed(0)}%` },
                  { label: 'Status',       val: selectedZone.status },
                ].map(({ label, val }) => (
                  <div key={label} className="rounded-lg p-2.5 bg-white/5 border border-white/10">
                    <p className="text-xs font-mono text-slate-400">{label}</p>
                    <p className="text-sm font-mono font-semibold text-slate-100 mt-0.5">{val}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* charts */}
          {analysisData && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <ZoneComparisonChart zones={analysisData.zones} />
              <RiskDistributionPie zones={analysisData.zones} />
            </div>
          )}
        </div>

        {/* right column – recommendation + radar */}
        <div className="space-y-6">
          <AIRecommendation data={analysisData} />
          {analysisData && <RiskFactorRadar features={analysisData.global_features} />}

          {/* zone list */}
          {analysisData?.zones && (
            <div className="glass-card p-4">
              <p className="data-label mb-3">ALL LANDING ZONES (RANKED)</p>
              <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                {analysisData.zones.map((zone, i) => {
                  const isRec = zone.id === analysisData.recommended_zone?.id
                  const riskColor =
                    zone.risk_score <= 20 ? '#22c55e' :
                    zone.risk_score <= 40 ? '#84cc16' :
                    zone.risk_score <= 60 ? '#f59e0b' :
                    zone.risk_score <= 80 ? '#f97316' : '#ef4444'
                  return (
                    <button
                      key={zone.id}
                      id={`zone-list-btn-${zone.id}`}
                      onClick={() => setSelectedZone(zone)}
                      className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-left
                                  transition-all duration-150
                                  ${isRec
                                    ? 'bg-green-500/10 border border-green-500/30'
                                    : 'bg-white/5 border border-white/5 hover:border-white/15'}`}
                    >
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-mono text-slate-400">{i + 1}.</span>
                        <span className="text-xs font-mono font-semibold text-slate-200">{zone.label}</span>
                        {isRec && <span className="text-xs text-green-400 font-mono">★</span>}
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-mono" style={{ color: riskColor }}>
                          {zone.risk_score}/100
                        </span>
                      </div>
                    </button>
                  )
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
