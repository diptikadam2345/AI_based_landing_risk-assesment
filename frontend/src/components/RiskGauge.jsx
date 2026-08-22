/**
 * RiskGauge — circular SVG progress ring showing risk score 0-100.
 */
export default function RiskGauge({ score = 0, size = 120, label = '' }) {
  const r = (size / 2) - 12
  const circumference = 2 * Math.PI * r
  const offset = circumference - (score / 100) * circumference

  const color =
    score <= 20 ? '#22c55e' :
    score <= 40 ? '#84cc16' :
    score <= 60 ? '#f59e0b' :
    score <= 80 ? '#f97316' :
                  '#ef4444'

  const riskLabel =
    score <= 20 ? 'VERY LOW' :
    score <= 40 ? 'LOW' :
    score <= 60 ? 'MODERATE' :
    score <= 80 ? 'HIGH' :
                  'CRITICAL'

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="progress-ring">
          {/* track */}
          <circle
            cx={size / 2} cy={size / 2} r={r}
            fill="none" stroke="rgba(255,255,255,0.08)"
            strokeWidth="8"
          />
          {/* fill */}
          <circle
            cx={size / 2} cy={size / 2} r={r}
            fill="none" stroke={color}
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            style={{
              filter: `drop-shadow(0 0 6px ${color}88)`,
              transition: 'stroke-dashoffset 0.8s cubic-bezier(0.4, 0, 0.2, 1)',
              transform: 'rotate(-90deg)',
              transformOrigin: '50% 50%',
            }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-mono font-bold text-white" style={{ fontSize: size * 0.22 }}>
            {Math.round(score)}
          </span>
          <span className="font-mono text-slate-400" style={{ fontSize: size * 0.09 }}>/ 100</span>
        </div>
      </div>
      {label && (
        <div className="text-center">
          <p className="text-xs font-mono text-slate-400 uppercase tracking-wider">{label}</p>
          <p className="text-sm font-mono font-semibold mt-0.5" style={{ color }}>{riskLabel}</p>
        </div>
      )}
    </div>
  )
}
