// 화면 틀. 시안은 390×844 고정 프레임이라, 그 좌표를 그대로 쓰되
// - 폭이 390보다 좁은 기기에서는 프레임 전체를 줄이고
// - 키가 844보다 큰 기기에서는 프레임을 늘려 아래에 붙은 요소가 화면 바닥에 오게 한다.
// 내리는 눈은 3D 장면(back)과 내용(children) 사이에 깔린다.
//
// fit을 주면 프레임 높이를 화면 높이에 딱 맞추고 늘리지 않는다. 내용은 위에서 아래로 쌓이고(flex),
// 화면이 넘치는 부분은 화면 안의 스크롤 영역(.frame-scroll)이 맡는다. 편지 쓰기·읽기가 쓴다.
//
// overlay는 내용 위에 덮는 것(팝업)이다. 내용이 바뀌어도 같은 자리에 남는다.
// 프레임은 화면보다 길 수 있어서, 지금 보이는 화면의 높이를 프레임 좌표로 바꾼 값을 CSS 변수 --view-h로 준다.

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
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
  /** 프레임을 화면 높이에 맞춘다 (내용이 길면 안쪽 .frame-scroll이 스크롤) */
  fit?: boolean
  /** 내용 위에 덮는 것 (팝업) */
  overlay?: ReactNode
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

export default function Screen({ back, snow = 45, snowGold = 0, snowBurst = 0, fit = false, overlay, children }: Props) {
  const { w, h } = useViewport()
  const scale = Math.min(1, w / FRAME_W)
  const minH = Math.max(FRAME_H, Math.ceil(h / scale))
  // 화면 높이를 프레임 좌표로 바꾼 값. 내림해서 페이지가 1px 스크롤되는 일을 막는다.
  const fitH = Math.floor(h / scale)
  const ref = useRef<HTMLDivElement>(null)
  const [frameH, setFrameH] = useState(fit ? fitH : minH)
  const style: CSSProperties & { '--view-h': string } = {
    ...(fit ? { height: fitH } : { minHeight: minH }),
    transform: scale < 1 ? `scale(${scale})` : undefined,
    '--view-h': `${fitH}px`,
  }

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
        <div
          ref={ref}
          className={fit ? 'frame frame-fit' : 'frame'}
          style={style}
        >
          {back}
          <div className="frame-snow">
            <Snow width={FRAME_W} height={frameH} count={snow} gold={snowGold} burst={snowBurst} />
          </div>
          {children}
          {overlay}
        </div>
      </div>
    </div>
  )
}
