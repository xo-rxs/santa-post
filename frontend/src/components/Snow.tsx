// 내리는 눈 (2D 캔버스 입자). 시안 design/source/Snow.dc.html을 옮겼다.

import { useEffect, useRef } from 'react'

type Flake = {
  x: number
  y: number
  r: number
  vx: number
  vy: number
  ph: number
  sw: number
  a: number
  gold: boolean
  burst?: boolean
  /** 터진 눈송이의 남은 수명 1→0. 0이 되면 사라진다 */
  life?: number
}

type Props = {
  width: number
  height: number
  /** 눈송이 개수 */
  count?: number
  /** 금색 눈송이 비율 0~1 */
  gold?: number
  /** 값이 바뀌어 참이 될 때마다 가운데서 터진다 (정답 축하용) */
  burst?: boolean | number
}

const TAU = 6.2832

function mk(w: number, h: number, anyY: boolean, gold: number): Flake {
  const r = Math.random()
  const size = r < 0.6 ? 0.9 + Math.random() * 1.1 : r < 0.9 ? 1.9 + Math.random() * 1.3 : 3 + Math.random() * 1.6
  return {
    x: Math.random() * w,
    y: anyY ? Math.random() * h : -6,
    r: size,
    vy: 0.22 + size * 0.16,
    vx: 0,
    ph: Math.random() * 6.28,
    sw: 0.25 + Math.random() * 0.55,
    a: 0.35 + Math.random() * 0.5,
    gold: Math.random() < gold,
  }
}

export default function Snow({ width, height, count = 60, gold = 0, burst = false }: Props) {
  const ref = useRef<HTMLCanvasElement>(null)
  const flakes = useRef<Flake[]>([])

  useEffect(() => {
    const keep = flakes.current.filter((f) => f.burst)
    for (let i = 0; i < count; i++) keep.push(mk(width, height, true, gold))
    flakes.current = keep
  }, [width, height, count, gold])

  useEffect(() => {
    if (!burst) return
    for (let i = 0; i < 110; i++) {
      const ang = Math.random() * Math.PI * 2
      const sp = 1.5 + Math.random() * 6.5
      flakes.current.push({
        x: width / 2,
        y: height * 0.26,
        r: 1.4 + Math.random() * 3,
        vx: Math.cos(ang) * sp,
        vy: Math.sin(ang) * sp - 3,
        ph: Math.random() * 6,
        sw: 0.4,
        a: 0.95,
        life: 1,
        burst: true,
        gold: Math.random() < 0.25,
      })
    }
  }, [burst, width, height])

  useEffect(() => {
    const c = ref.current
    if (!c) return
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    c.width = Math.round(width * dpr)
    c.height = Math.round(height * dpr)
    const ctx = c.getContext('2d')
    if (!ctx) return
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    let raf = 0
    let last = performance.now()
    const loop = (now: number) => {
      const dt = Math.min(48, now - last) / 16.67
      last = now
      ctx.clearRect(0, 0, width, height)
      const keep: Flake[] = []
      for (const f of flakes.current) {
        if (f.burst) {
          f.vx *= Math.pow(0.965, dt)
          f.vy = f.vy * Math.pow(0.965, dt) + 0.07 * dt
          f.x += f.vx * dt
          f.y += f.vy * dt
          f.life = (f.life ?? 1) - 0.011 * dt
          if (f.life <= 0 || f.y > height + 10 || f.x < -10 || f.x > width + 10) continue
        } else {
          f.ph += 0.012 * dt
          f.y += f.vy * dt
          f.x += Math.sin(f.ph) * f.sw * 0.5 * dt
          if (f.y > height + 6) Object.assign(f, mk(width, height, false, gold))
        }
        // 터진 눈송이는 수명이 다해 가면 흐려진다.
        const al = f.burst ? f.a * Math.min(1, (f.life ?? 1) * 1.8) : f.a
        ctx.globalAlpha = al * 0.35
        ctx.fillStyle = f.gold ? '#F5C451' : '#F6F2EA'
        if (f.r > 2.4) {
          ctx.beginPath()
          ctx.arc(f.x, f.y, f.r * 1.9, 0, TAU)
          ctx.fill()
        }
        ctx.globalAlpha = al
        ctx.beginPath()
        ctx.arc(f.x, f.y, f.r, 0, TAU)
        ctx.fill()
        keep.push(f)
      }
      flakes.current = keep
      ctx.globalAlpha = 1
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [width, height, gold])

  return (
    <div aria-hidden="true" style={{ position: 'relative', width, height, pointerEvents: 'none' }}>
      <canvas ref={ref} style={{ position: 'absolute', inset: 0, display: 'block', width: '100%', height: '100%' }} />
    </div>
  )
}
