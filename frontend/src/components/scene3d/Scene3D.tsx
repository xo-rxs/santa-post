// 3D 장면 부품. 시안 design/source/Scene3D.dc.html을 옮겼다.
// WebGL로 그린 뒤 보이는 2D 캔버스에 옮겨 그린다 (뒤 배경·가장자리 흐림·이름표를 2D로 얹기 위해).
// 시안은 숨은 렌더러 하나를 여러 장면이 나눠 썼지만, 실제 화면은 장면이 1~2개라 부품마다 하나씩 둔다.

import { useEffect, useRef, useState, type PointerEvent } from 'react'
import VillageView from './VillageView'
import { GLOBE_K0, GLOBE_K_MAX, GLOBE_K_MIN, type BuiltScene, type LiveParams, type SceneInput, type SceneName } from './types'
import './Scene3D.css'

type CommonProps = {
  width: number
  height: number
}

type LiveProps = CommonProps & {
  scene: SceneName
  /** 지구본: loading(북극 적재 중) / flight(비행 중) */
  mode?: 'loading' | 'flight'
  /** 지구본 비행 진행도 0~1 */
  progress?: number
  /** 지구본: 카메라가 썰매를 따라간다. 꺼져 있으면 드래그로 돌릴 수 있다. */
  follow?: boolean
  /** 지구본: 받는 사람 집 위치. 기본값은 시안의 서울 근처 값. */
  homeLat?: number
  homeLon?: number
  /** 지구본: 크기 배율. 화면마다 다르다 (위치 1.2, 적재·비행 1.36) */
  zoom?: number
  /** 지구본: 내려다보는 기울기(도). 화면마다 다르다 (위치 28, 적재·비행 42) */
  tilt?: number
  /** 지구본: 받은 편지 수. 주면 썰매의 짐이 편지 수만큼 커진다 (적재 화면). 주지 않으면 기본 모습 */
  letters?: number
  /** 지구본: 확대·축소 버튼과 두 손가락 확대를 켠다. 썰매를 따라가는 동안에는 꺼진다 */
  zoomable?: boolean
  /** 지구본: 확대·축소 버튼의 위쪽 자리(px, 장면 기준). 화면 위에서 10px에 오도록 화면마다 맞춘다 */
  zoomTop?: number
  /** 산타: reveal(손 흔듦) / secret(뒤돌아섬) */
  variant?: 'reveal' | 'secret'
  /** 썰매: 달 추가 */
  moon?: boolean
  /** false면 time 시각의 자세로 한 번만 그린다 */
  animate?: boolean
  /** 드래그로 돌리기 */
  drag?: boolean
  time?: number
}

type Props = LiveProps | (CommonProps & { scene: 'village' | 'window' })

const LABELS: Record<SceneName, string> = {
  sleigh: '순록 두 마리가 끄는 산타 썰매 3D 모델',
  santa: '산타 3D 모델',
  mailbox: '눈 쌓인 빨간 우체통 3D 모델',
  postoffice: '산타가 손을 흔드는 북극 우체국 3D 모델',
  globe: '북극 우체국에서 우리 집까지 썰매 경로가 그려진 점 지구본',
  arrival: '지붕 위에 내려앉은 산타 썰매와 굴뚝으로 들어가는 편지',
}

/** 프레임 간격 하한(ms). 약 30fps로 제한한다. */
const FRAME_MS = 30

export default function Scene3D(props: Props) {
  const { scene } = props
  if (scene === 'village' || scene === 'window') {
    return <VillageView variant={scene} width={props.width} height={props.height} />
  }
  return <LiveScene {...(props as LiveProps)} />
}

function LiveScene({
  scene,
  width,
  height,
  mode = 'loading',
  progress = 0.37,
  follow = false,
  homeLat = 38.6,
  homeLon = 127,
  zoom = 1,
  tilt = 60,
  letters,
  zoomable = true,
  zoomTop = 10,
  variant = 'reveal',
  moon = false,
  animate = true,
  drag = true,
  time = 0,
}: LiveProps) {
  const ref = useRef<HTMLCanvasElement>(null)
  const live = useRef<LiveParams>({ mode, progress, follow })
  const input = useRef<SceneInput>({ ux: 0, uy: 0, uz: 1, dragging: false })
  const clock = useRef(0)
  const last = useRef({ x: 0, y: 0 })
  /** 캔버스에 닿아 있는 손가락들. 둘 이상이면 벌린 거리로 확대한다. */
  const points = useRef(new Map<number, [number, number]>())
  const pinch = useRef(0)
  /** 확대가 끝에 닿았는지: -1 가장 작음, 1 가장 큼. 닿은 쪽 버튼을 흐리게 한다. */
  const [zoomEnd, setZoomEnd] = useState<-1 | 0 | 1>(0)
  /** 정지 화면을 다시 그린다 (animate가 false일 때) */
  const redraw = useRef<(() => void) | null>(null)

  useEffect(() => {
    live.current = { mode, progress, follow }
    redraw.current?.()
  }, [mode, progress, follow])

  useEffect(() => {
    const cv = ref.current
    if (!cv) return
    const pr = Math.min(2, window.devicePixelRatio || 1)
    const pw = Math.round(width * pr)
    const ph = Math.round(height * pr)
    cv.width = pw
    cv.height = ph
    const ctx = cv.getContext('2d')
    if (!ctx) return

    let dead = false
    let raf = 0
    let visible = true
    let dispose = () => {}
    const io = new IntersectionObserver((es) => {
      visible = es[es.length - 1].isIntersecting
    })
    io.observe(cv)

    import('./scenes')
      .then((m) => {
        if (dead) return
        const built: BuiltScene = m.buildScene(scene, {
          w: width,
          h: height,
          variant,
          moon,
          homeLat,
          homeLon,
          zoom: Math.max(0.5, zoom),
          tilt,
          letters: letters === undefined ? null : Math.max(1, letters),
          live: () => live.current,
          input: input.current,
        })
        const renderer = m.createRenderer(pw, ph)
        let broken = false
        renderer.domElement.addEventListener('webglcontextlost', (e) => {
          e.preventDefault()
          broken = true
        })
        dispose = () => {
          renderer.dispose()
          renderer.forceContextLoss()
        }

        const draw = () => {
          if (dead || broken) return
          renderer.render(built.scene, built.cam)
          ctx.setTransform(1, 0, 0, 1, 0, 0)
          ctx.globalAlpha = 1
          ctx.clearRect(0, 0, pw, ph)
          built.back?.(ctx, pw, ph, pr)
          ctx.drawImage(renderer.domElement, 0, 0)
          if (built.fade) {
            const f = built.fade
            ctx.save()
            ctx.globalCompositeOperation = 'destination-in'
            ctx.translate(pw * f[0], ph * f[1])
            ctx.scale(pw * f[2], ph * f[3])
            const gr = ctx.createRadialGradient(0, 0, f[4], 0, 0, 1)
            gr.addColorStop(0, 'rgba(0,0,0,1)')
            gr.addColorStop(1, 'rgba(0,0,0,0)')
            ctx.fillStyle = gr
            ctx.fillRect(-10, -10, 20, 20)
            ctx.restore()
          }
          built.over?.(ctx, pw, ph, pr)
        }

        if (!animate) {
          redraw.current = () => {
            built.update?.(time, 0)
            draw()
          }
          redraw.current()
          // 이름표 글꼴이 늦게 오면 한 번 더 그린다.
          void document.fonts.ready.then(() => redraw.current?.())
          return
        }

        let lastT = 0
        const loop = (now: number) => {
          if (dead) return
          raf = requestAnimationFrame(loop)
          // 화면 밖이거나 탭이 숨겨져 있으면 쉰다.
          if (!visible || document.hidden || broken) {
            lastT = 0
            return
          }
          if (lastT && now - lastT < FRAME_MS) return
          const dt = lastT ? Math.min(0.1, (now - lastT) / 1000) : 0.016
          lastT = now
          clock.current += dt
          built.update?.(clock.current, dt)
          draw()
        }
        raf = requestAnimationFrame(loop)
      })
      .catch((e) => {
        console.warn('3D 장면을 그리지 못했어요', e)
        ctx.setTransform(1, 0, 0, 1, 0, 0)
        ctx.clearRect(0, 0, pw, ph)
      })

    return () => {
      dead = true
      cancelAnimationFrame(raf)
      io.disconnect()
      redraw.current = null
      dispose()
    }
  }, [scene, width, height, variant, moon, homeLat, homeLon, zoom, tilt, letters, animate, time])

  const globe = scene === 'globe'
  /** 카메라가 썰매를 따라가는 중. 장면이 돌린 값과 확대를 처음으로 되돌린다 (globe.ts). */
  const following = globe && mode === 'flight' && follow
  const locked = !drag || following
  const zoomUi = globe && drag && zoomable && !following
  if (following && zoomEnd !== 0) setZoomEnd(0)

  const spread = () => {
    const [a, b] = Array.from(points.current.values())
    return a && b ? Math.hypot(a[0] - b[0], a[1] - b[1]) : 0
  }
  const setZoom = (v: number) => {
    const k = GLOBE_K0 * Math.max(0.5, zoom)
    const lo = GLOBE_K_MIN / k
    const hi = GLOBE_K_MAX / k
    const s = input.current
    s.uz = Math.max(lo, Math.min(hi, v))
    s.touched = clock.current
    setZoomEnd(s.uz <= lo * 1.001 ? -1 : s.uz >= hi * 0.999 ? 1 : 0)
    redraw.current?.()
  }

  const onDown = (e: PointerEvent<HTMLCanvasElement>) => {
    if (locked) return
    points.current.set(e.pointerId, [e.clientX, e.clientY])
    input.current.touched = clock.current
    if (points.current.size >= 2 && globe && zoomable) {
      pinch.current = spread()
      input.current.dragging = false
    } else {
      input.current.dragging = true
      last.current = { x: e.clientX, y: e.clientY }
    }
    try {
      e.currentTarget.setPointerCapture(e.pointerId)
    } catch {
      // 포인터 캡처를 못 해도 돌리는 데는 지장이 없다.
    }
  }
  const onMove = (e: PointerEvent<HTMLCanvasElement>) => {
    const s = input.current
    if (points.current.has(e.pointerId)) points.current.set(e.pointerId, [e.clientX, e.clientY])
    if (pinch.current > 0 && points.current.size >= 2) {
      const d = spread()
      if (d > 0) setZoom((s.uz * d) / pinch.current)
      pinch.current = d
      return
    }
    if (!s.dragging) return
    const dx = e.clientX - last.current.x
    const dy = e.clientY - last.current.y
    last.current = { x: e.clientX, y: e.clientY }
    s.touched = clock.current
    if (globe) {
      // 확대한 만큼 덜 돌려서, 손가락이 움직인 거리와 지구본이 움직인 거리가 비슷하게 한다.
      const z = s.uz || 1
      s.ux += (dx * 0.35) / z
      s.uy = Math.max(-45, Math.min(28, s.uy + (dy * 0.35) / z))
    } else {
      s.ux += dx * 0.012
      s.uy = Math.max(-0.35, Math.min(0.5, s.uy + dy * 0.006))
    }
    redraw.current?.()
  }
  const onUp = (e: PointerEvent<HTMLCanvasElement>) => {
    points.current.delete(e.pointerId)
    pinch.current = 0
    input.current.dragging = false
    // 두 손가락 중 하나만 떼면 남은 손가락으로 이어서 돌린다.
    const [rest] = Array.from(points.current.values())
    if (rest && points.current.size === 1) {
      last.current = { x: rest[0], y: rest[1] }
      input.current.dragging = true
    }
  }

  const canvas = (
    <canvas
      ref={ref}
      role="img"
      aria-label={LABELS[scene]}
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onUp}
      style={{ display: 'block', width, height, touchAction: drag ? 'none' : 'auto', cursor: drag ? 'grab' : 'default' }}
    />
  )
  if (!globe) return canvas

  return (
    <div style={{ position: 'relative', width, height }}>
      {canvas}
      {zoomUi && (
        <div role="group" aria-label="지구본 확대와 축소" className="globe-zoom" style={{ top: zoomTop }}>
          <button type="button" aria-label="지구본 확대" aria-disabled={zoomEnd === 1} onClick={() => setZoom(input.current.uz * 1.4)}>
            <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
              <path d="M12 5v14" />
              <path d="M5 12h14" />
            </svg>
          </button>
          <i aria-hidden="true" />
          <button type="button" aria-label="지구본 축소" aria-disabled={zoomEnd === -1} onClick={() => setZoom(input.current.uz / 1.4)}>
            <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
              <path d="M5 12h14" />
            </svg>
          </button>
        </div>
      )}
    </div>
  )
}
