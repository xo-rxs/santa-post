import { lazy, Suspense, useEffect } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { api } from './api/client'
import { usePageViews } from './lib/analytics'
import { ASK_SERVER_FROM, useServiceEnded } from './lib/serviceEnd'
import Arrived from './screens/Arrived'
import Created from './screens/Created'
import Ended from './screens/Ended'
import Flight from './screens/Flight'
import Guess from './screens/Guess'
import Inbox from './screens/Inbox'
import Loading from './screens/Loading'
import Location from './screens/Location'
import Login from './screens/Login'
import Main from './screens/Main'
import Privacy from './screens/Privacy'
import Read from './screens/Read'
import Sent from './screens/Sent'
import Write from './screens/Write'

// 개발 확인용 화면은 개발 서버에서만 연다.
const DevFog = import.meta.env.DEV ? lazy(() => import('./pages/DevFog')) : null
const DevScenes = import.meta.env.DEV ? lazy(() => import('./pages/DevScenes')) : null
const DevMusic = import.meta.env.DEV ? lazy(() => import('./pages/DevMusic')) : null

export default function App() {
  // 서비스가 끝났으면(API가 410 SERVICE_ENDED) 어느 주소로 오든 종료 화면만 보여준다.
  const ended = useServiceEnded()
  usePageViews()
  useEffect(() => {
    // 랜딩은 API를 부르지 않으므로, 종료가 가까워지면 뜰 때 한 번 물어본다.
    if (Date.now() >= ASK_SERVER_FROM) api.me().catch(() => {})
  }, [])
  if (ended) return <Ended />

  return (
    <Suspense fallback={null}>
      <Routes>
        {DevFog && <Route path="/dev/fog" element={<DevFog />} />}
        {DevScenes && <Route path="/dev/scenes" element={<DevScenes />} />}
        {DevMusic && <Route path="/dev/music" element={<DevMusic />} />}
        <Route path="/" element={<Main />} />
        <Route path="/login" element={<Login key="create" />} />
        <Route path="/login/return" element={<Login key="return" returning />} />
        <Route path="/privacy" element={<Privacy />} />
        <Route path="/created" element={<Created />} />
        <Route path="/to/:code" element={<Write />} />
        <Route path="/sent/:receiptId" element={<Sent />} />
        <Route path="/location" element={<Location />} />
        <Route path="/loading" element={<Loading />} />
        <Route path="/flight" element={<Flight key="real" />} />
        <Route path="/flight/preview" element={<Flight key="preview" preview />} />
        <Route path="/arrived" element={<Arrived />} />
        <Route path="/inbox" element={<Inbox />} />
        <Route path="/letters/:id" element={<Read />} />
        <Route path="/letters/:id/guess" element={<Guess />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  )
}
