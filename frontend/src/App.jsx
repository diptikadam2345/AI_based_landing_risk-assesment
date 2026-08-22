import { useState, useEffect, useCallback } from 'react'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import StarField from './components/StarField'
import Header from './components/Header'
import Dashboard from './pages/Dashboard'
import AnalyzePage from './pages/AnalyzePage'
import ZonesPage from './pages/ZonesPage'
import ReportPage from './pages/ReportPage'
import apiService from './services/api'

export default function App() {
  const [systemOnline, setSystemOnline] = useState(false)
  const [analysisData, setAnalysisData] = useState(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState(null)

  // ── check system health on mount ─────────────────────────────────────────
  useEffect(() => {
    apiService.health()
      .then(() => setSystemOnline(true))
      .catch(() => setSystemOnline(false))
  }, [])

  // ── load demo ─────────────────────────────────────────────────────────────
  const handleLoadDemo = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    try {
      const { data } = await apiService.demo()
      setAnalysisData(data)
    } catch (err) {
      setError(err.response?.data?.detail ?? 'Failed to load demo terrain. Is the backend running?')
    } finally {
      setIsLoading(false)
    }
  }, [])

  // ── upload & analyze ──────────────────────────────────────────────────────
  const handleFileAnalyze = useCallback(async (file) => {
    setIsLoading(true)
    setError(null)
    try {
      const { data } = await apiService.analyze(file)
      setAnalysisData(data)
    } catch (err) {
      setError(err.response?.data?.detail ?? 'Analysis failed. Check image format.')
    } finally {
      setIsLoading(false)
    }
  }, [])

  const sharedProps = {
    analysisData,
    onLoadDemo: handleLoadDemo,
    onFileAnalyze: handleFileAnalyze,
    isLoading,
    error,
  }

  return (
    <BrowserRouter>
      {/* space background */}
      <StarField />
      <div className="grid-overlay" />

      {/* app shell */}
      <div className="relative min-h-screen flex flex-col">
        <Header systemOnline={systemOnline} />

        {/* loading overlay */}
        {isLoading && (
          <div className="fixed inset-0 z-50 flex items-center justify-center"
               style={{ background: 'rgba(2,4,8,0.7)', backdropFilter: 'blur(4px)' }}>
            <div className="glass-card p-8 text-center">
              <div className="spinner mx-auto mb-4" />
              <p className="font-mono text-cyan-400 text-sm tracking-widest">ANALYZING TERRAIN…</p>
              <p className="font-mono text-slate-500 text-xs mt-2">Running CV pipeline + ML inference</p>
            </div>
          </div>
        )}

        <main className="flex-1">
          <Routes>
            <Route path="/"        element={<Dashboard  {...sharedProps} />} />
            <Route path="/analyze" element={<AnalyzePage {...sharedProps} />} />
            <Route path="/zones"   element={<ZonesPage   analysisData={analysisData} />} />
            <Route path="/report"  element={<ReportPage  analysisData={analysisData} />} />
          </Routes>
        </main>

        {/* footer */}
        <footer className="relative z-10 border-t border-white/5 py-4 px-4 text-center"
                style={{ background: 'rgba(5,13,26,0.5)' }}>
          <p className="text-xs font-mono text-slate-600">
            SW08 · AI-Based Planetary Landing Risk Assessment · Academic Prototype
          </p>
        </footer>
      </div>
    </BrowserRouter>
  )
}
