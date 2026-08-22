/**
 * Terrain visualizer with toggleable overlays:
 *   - Risk Heatmap
 *   - Hazard Markers
 *   - Landing Zones
 *
 * Clicking a zone fires onZoneClick(zone).
 */
import { useState } from 'react'
import { Eye, Flame, Target, Map } from 'lucide-react'

const ZONE_COLORS = {
  safe:     '#22c55e',
  low:      '#84cc16',
  moderate: '#f59e0b',
  high:     '#f97316',
  critical: '#ef4444',
}

export default function TerrainViewer({ data, onZoneClick }) {
  const [showHeatmap,  setShowHeatmap]  = useState(false)
  const [showHazards,  setShowHazards]  = useState(true)
  const [showZones,    setShowZones]    = useState(true)

  if (!data) return (
    <div className="glass-card aspect-square flex items-center justify-center">
      <p className="text-slate-500 font-mono text-sm">No terrain data</p>
    </div>
  )

  const { images, zones, recommended_zone } = data

  const imgSrc = () => {
    if (showHeatmap) return `data:image/png;base64,${images.risk_heatmap}`
    if (showHazards && showZones) return `data:image/png;base64,${images.combined}`
    if (showHazards)  return `data:image/png;base64,${images.hazard_overlay}`
    if (showZones)    return `data:image/png;base64,${images.zones_overlay}`
    return `data:image/png;base64,${images.original}`
  }

  // Zones are laid out on a 512x512 image; we use percentage positions
  const IMG_W = 512, IMG_H = 512

  const Toggle = ({ active, onToggle, icon: Icon, label }) => (
    <button
      id={`toggle-${label.toLowerCase().replace(/\s+/g, '-')}`}
      onClick={onToggle}
      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono font-semibold
                  border transition-all duration-200
                  ${active
                    ? 'bg-cyan-400/15 border-cyan-400/50 text-cyan-400'
                    : 'bg-white/5 border-white/10 text-slate-400 hover:text-slate-200'}`}
    >
      <Icon size={12} />
      {label}
    </button>
  )

  return (
    <div className="glass-card p-4">
      {/* toolbar */}
      <div className="flex items-center gap-2 mb-3 flex-wrap">
        <span className="text-xs font-mono text-slate-400 mr-1">OVERLAYS:</span>
        <Toggle active={showHeatmap}  onToggle={() => setShowHeatmap(p => !p)}  icon={Flame}  label="Risk Heatmap" />
        <Toggle active={showHazards}  onToggle={() => setShowHazards(p => !p)}  icon={Target} label="Hazards" />
        <Toggle active={showZones}    onToggle={() => setShowZones(p => !p)}    icon={Map}    label="Landing Zones" />
      </div>

      {/* image */}
      <div className="terrain-container">
        <img
          src={imgSrc()}
          alt="Terrain analysis"
          className="w-full h-full object-cover rounded-xl"
          draggable={false}
        />

        {/* clickable zone overlays */}
        {showZones && zones && (
          <div className="absolute inset-0">
            {zones.map(zone => {
              const x  = (zone.x0 / IMG_W) * 100
              const y  = (zone.y0 / IMG_H) * 100
              const w  = ((zone.x1 - zone.x0) / IMG_W) * 100
              const h  = ((zone.y1 - zone.y0) / IMG_H) * 100
              const isRec = zone.id === recommended_zone?.id
              const color = ZONE_COLORS[zone.color_status] || '#888'

              return (
                <div
                  key={zone.id}
                  id={`zone-${zone.id}`}
                  onClick={() => onZoneClick?.(zone)}
                  className="absolute cursor-pointer group transition-all duration-200"
                  style={{
                    left: `${x}%`, top: `${y}%`,
                    width: `${w}%`, height: `${h}%`,
                    border: isRec
                      ? `2px solid ${color}`
                      : `1px solid ${color}44`,
                    background: isRec ? `${color}18` : `${color}08`,
                  }}
                >
                  {/* label */}
                  <span
                    className="absolute top-1 left-1 text-[10px] font-mono font-bold px-1 rounded"
                    style={{ background: `${color}33`, color }}
                  >
                    {zone.label}
                  </span>

                  {/* recommended marker */}
                  {isRec && (
                    <div className="absolute inset-0 flex items-center justify-center">
                      <div
                        className="w-5 h-5 rounded-full border-2 recommended-pulse"
                        style={{ borderColor: color, background: `${color}44` }}
                      />
                    </div>
                  )}

                  {/* tooltip on hover */}
                  <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1 hidden group-hover:block z-30 pointer-events-none">
                    <div className="glass-card px-2 py-1 text-xs font-mono whitespace-nowrap">
                      <p className="font-semibold" style={{ color }}>{zone.label}</p>
                      <p className="text-slate-300">Risk: {zone.risk_score}/100</p>
                      <p className="text-slate-400">{zone.status}</p>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}

        {/* scan line effect */}
        <div className="scan-line pointer-events-none" />
      </div>

      {/* legend */}
      <div className="flex items-center gap-4 mt-3 flex-wrap">
        <span className="text-xs font-mono text-slate-400">LEGEND:</span>
        {[
          { color: '#22c55e', label: 'Safe' },
          { color: '#f59e0b', label: 'Moderate' },
          { color: '#f97316', label: 'High' },
          { color: '#ef4444', label: 'Critical' },
        ].map(({ color, label }) => (
          <div key={label} className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full" style={{ background: color }} />
            <span className="text-xs font-mono text-slate-400">{label}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
