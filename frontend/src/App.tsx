import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router-dom'

// 개발 확인용 화면은 개발 서버에서만 연다.
const DevFog = import.meta.env.DEV ? lazy(() => import('./pages/DevFog')) : null
const DevScenes = import.meta.env.DEV ? lazy(() => import('./pages/DevScenes')) : null
const DevMusic = import.meta.env.DEV ? lazy(() => import('./pages/DevMusic')) : null

// 화면은 아직 없다. 뼈대가 뜨는지 확인하는 자리 표시 화면.
function Placeholder() {
  return (
    <main className="screen">
      <h1 style={{ fontSize: 32, marginTop: 80 }}>산타 우편</h1>
      <p style={{ color: 'var(--text-sub)' }}>개발 환경이 준비됐어요.</p>
    </main>
  )
}

export default function App() {
  return (
    <Suspense fallback={null}>
      <Routes>
        {DevFog && <Route path="/dev/fog" element={<DevFog />} />}
        {DevScenes && <Route path="/dev/scenes" element={<DevScenes />} />}
        {DevMusic && <Route path="/dev/music" element={<DevMusic />} />}
        <Route path="*" element={<Placeholder />} />
      </Routes>
    </Suspense>
  )
}
