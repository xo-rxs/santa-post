// 화면 틀. 시안은 390×844 고정 프레임이라, 그 좌표를 그대로 쓰되
// - 폭이 390보다 좁은 기기에서는 프레임 전체를 줄이고
// - 키가 844보다 큰 기기에서는 프레임을 늘려 아래에 붙은 요소가 화면 바닥에 오게 한다.
// 내리는 눈은 3D 장면(back)과 내용(children) 사이에 깔린다.

import { useEffect, useRef, useState, type ReactNode } from 'react'
import Snow from '../components/Snow'
import './screens.css'

export const FRAME_W = 390
export const FRAME_H = 844

type Props = {
  /** 눈 뒤에 깔리는 것 (3D 장면 등) */
  back?: ReactNode
  /** 눈송이 개수 */
  snow?: number
  snowGold?: number
  snowBurst?: number
  children: ReactNode
}

function useViewport() {
  const [v, setV] = useState(() => ({ w: window.innerWidth, h: window.innerHeight }))
  useEffect(() => {
    const on = () => setV({ w: window.innerWidth, h: window.innerHeight })
    window.addEventListener('resize', on)
    return () => window.removeEventListener('resize', on)
  }, [])
  return v
}

export default function Screen({ back, snow = 45, snowGold = 0, snowBurst = 0, children }: Props) {
  const { w, h } = useViewport()
  const scale = Math.min(1, w / FRAME_W)
  const minH = Math.max(FRAME_H, Math.ceil(h / scale))
  const ref = useRef<HTMLDivElement>(null)
  const [frameH, setFrameH] = useState(minH)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const ro = new ResizeObserver(() => setFrameH(el.offsetHeight))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  return (
    <div className="frame-outer">
      <div style={{ width: FRAME_W * scale, height: frameH * scale }}>
        <div ref={ref} className="frame" style={{ minHeight: minH, transform: scale < 1 ? `scale(${scale})` : undefined }}>
          {back}
          <div className="frame-snow">
            <Snow width={FRAME_W} height={frameH} count={snow} gold={snowGold} burst={snowBurst} />
          </div>
          {children}
        </div>
      </div>
    </div>
  )
}
