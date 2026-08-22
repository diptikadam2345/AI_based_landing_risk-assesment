import { NavLink } from 'react-router-dom'
import { Satellite, BarChart2, FileText, Activity } from 'lucide-react'

const NAV = [
  { to: '/',        label: 'Dashboard', icon: Activity },
  { to: '/analyze', label: 'Analyze',   icon: Satellite },
  { to: '/zones',   label: 'Zones',     icon: BarChart2 },
  { to: '/report',  label: 'Report',    icon: FileText },
]

export default function Header({ systemOnline }) {
  return (
    <header className="relative z-20 border-b border-white/10 backdrop-blur-md"
            style={{ background: 'rgba(5,13,26,0.85)' }}>
      <div className="max-w-screen-2xl mx-auto px-4 py-3 flex items-center justify-between">
        {/* brand */}
        <div className="flex items-center gap-4">
          <div className="relative">
            <div className="w-10 h-10 rounded-full border-2 border-cyan-400/60 flex items-center justify-center"
                 style={{ boxShadow: '0 0 16px rgba(34,211,238,0.3)' }}>
              <Satellite size={18} className="text-cyan-400" />
            </div>
            <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-green-400 border-2 border-space-950" />
          </div>
          <div>
            <h1 className="text-base font-bold font-mono tracking-widest text-white uppercase">
              Planetary Landing AI
            </h1>
            <p className="text-xs font-mono text-slate-500 tracking-wider">MISSION SW08</p>
          </div>
        </div>

        {/* nav */}
        <nav className="hidden md:flex items-center gap-1">
          {NAV.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                `flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-mono transition-all duration-200
                 ${isActive
                   ? 'text-cyan-400 bg-cyan-400/10 border border-cyan-400/30'
                   : 'text-slate-400 hover:text-slate-200 hover:bg-white/5'}`
              }
            >
              <Icon size={14} />
              {label}
            </NavLink>
          ))}
        </nav>

        {/* status */}
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-full border border-white/10"
             style={{ background: 'rgba(10,22,40,0.8)' }}>
          <span className={`w-2 h-2 rounded-full ${systemOnline ? 'bg-green-400 animate-pulse' : 'bg-red-400'}`} />
          <span className="text-xs font-mono tracking-widest text-slate-300">
            {systemOnline ? 'SYSTEM ONLINE' : 'CONNECTING…'}
          </span>
        </div>
      </div>
    </header>
  )
}
