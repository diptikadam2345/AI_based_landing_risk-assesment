import axios from 'axios'

const api = axios.create({
  baseURL: '/api',
  timeout: 60000,
})

export const apiService = {
  health: () => api.get('/health'),
  demo: () => api.get('/demo'),
  analyze: (file) => {
    const form = new FormData()
    form.append('file', file)
    return api.post('/analyze', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
  },
  predictRisk: (features) => api.post('/predict-risk', features),
  getLandingZones: () => api.get('/landing-zones'),
  getZoneDetail: (zoneId) => api.get(`/landing-zones/${zoneId}`),
  getStatistics: () => api.get('/statistics'),
}

export default apiService
