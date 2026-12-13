import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import Arrived from './screens/Arrived'
import Created from './screens/Created'
import Flight from './screens/Flight'
import Guess from './screens/Guess'
import Inbox from './screens/Inbox'
import Loading from './screens/Loading'
import Location from './screens/Location'
import Login from './screens/Login'
import Main from './screens/Main'
import Read from './screens/Read'
import Sent from './screens/Sent'
import Write from './screens/Write'

// 개발 확인용 화면은 개발 서버에서만 연다.
const DevFog = import.meta.env.DEV ? lazy(() => import('./pages/DevFog')) : null
const DevScenes = import.meta.env.DEV ? lazy(() => import('./pages/DevScenes')) : null
const DevMusic = import.meta.env.DEV ? lazy(() => import('./pages/DevMusic')) : null

export default function App() {
  return (
    <Suspense fallback={null}>
      <Routes>
        {DevFog && <Route path="/dev/fog" element={<DevFog />} />}
        {DevScenes && <Route path="/dev/scenes" element={<DevScenes />} />}
        {DevMusic && <Route path="/dev/music" element={<DevMusic />} />}
        <Route path="/" element={<Main />} />
        <Route path="/login" element={<Login />} />
        <Route path="/created" element={<Created />} />
        <Route path="/to/:code" element={<Write />} />
        <Route path="/sent/:receiptId" element={<Sent />} />
        <Route path="/location" element={<Location />} />
        <Route path="/loading" element={<Loading />} />
        <Route path="/flight" element={<Flight />} />
        <Route path="/arrived" element={<Arrived />} />
        <Route path="/inbox" element={<Inbox />} />
        <Route path="/letters/:id" element={<Read />} />
        <Route path="/letters/:id/guess" element={<Guess />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  )
}
