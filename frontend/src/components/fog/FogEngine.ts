// 김 서린 유리의 캔버스 로직. 시안 design/source/FogWindow.dc.html을 그대로 옮겼다.
// 층: 김(fog) → 물방울(drop) → 손가락 빛 점(glow). 닦인 자리는 화면 밖 mask에 모았다가
// 김 이미지에서 destination-out으로 뺀다.

import { VH, VW, cloneLetter, rng, serializeLetter, type Letter, type Stroke, type StrokePoint } from './strokes'

export type FogStage = 'fog' | 'playing' | 'done' | 'refog'

export type FogHandlers = {
  onEmptyChange?: (empty: boolean) => void
  onChange?: (letter: Letter) => void
  onDone?: () => void
}

type XY = [number, number]
type Ctx = CanvasRenderingContext2D

const TAU = 6.2832
/** "김 닦기"를 누른 뒤 재생이 시작되기까지 ms */
const PLAY_DELAY = 400
/** 김이 다시 차오르는 프레임 수 */
const REFOG_FRAMES = 70

export class FogEngine {
  strokes: Letter = []
  handlers: FogHandlers = {}
  /** 마지막 재생이 끝까지 갔는지 */
  finished = false

  private readonly cf: HTMLCanvasElement
  private readonly cd: HTMLCanvasElement
  private readonly cg: HTMLCanvasElement
  private readonly W: number
  private readonly H: number
  private readonly dpr: number
  private readonly sc: number
  private readonly ox: number
  private readonly oy: number
  private readonly mask: HTMLCanvasElement
  private readonly fogImg: HTMLCanvasElement
  private readonly fx: Ctx
  private readonly dx: Ctx
  private readonly gx: Ctx
  private readonly mx: Ctx

  private cur: Stroke | null = null
  private busy = false
  private dead = false
  private anim = 0
  private t0 = 0
  private lastUp = 0

  constructor(cf: HTMLCanvasElement, cd: HTMLCanvasElement, cg: HTMLCanvasElement, W: number, H: number) {
    this.cf = cf
    this.cd = cd
    this.cg = cg
    this.W = W
    this.H = H
    this.dpr = Math.min(2, window.devicePixelRatio || 1)
    const pw = Math.round(W * this.dpr)
    const ph = Math.round(H * this.dpr)
    for (const c of [cf, cd, cg]) {
      c.width = pw
      c.height = ph
    }
    this.mask = document.createElement('canvas')
    this.mask.width = pw
    this.mask.height = ph
    this.fx = cf.getContext('2d')!
    this.dx = cd.getContext('2d')!
    this.gx = cg.getContext('2d')!
    this.mx = this.mask.getContext('2d')!
    for (const x of [this.fx, this.dx, this.gx, this.mx]) x.setTransform(this.dpr, 0, 0, this.dpr, 0, 0)
    this.sc = Math.min(W / VW, H / VH)
    this.ox = (W - VW * this.sc) / 2
    this.oy = (H - VH * this.sc) / 2
    this.fogImg = this.makeFog(pw, ph)
  }

  dispose() {
    this.dead = true
    cancelAnimationFrame(this.anim)
  }

  setStrokes(letter: Letter) {
    this.strokes = cloneLetter(letter)
  }

  /** 지금 획을 저장용 형식으로 돌려준다. */
  snapshot(): Letter {
    return serializeLetter(this.strokes)
  }

  /** 쓰기 모드 초기 상태: 가진 획을 전부 닦아 놓은 창문. */
  showWritten() {
    cancelAnimationFrame(this.anim)
    this.resetFog()
    this.drawAllInstant()
    this.compose()
  }

  /** 재생·썸네일 모드의 상태 전환. animate가 false면 정지 화면으로 바로 그린다. */
  applyStage(stage: FogStage, animate: boolean, progress = 0.5) {
    cancelAnimationFrame(this.anim)
    this.clearGlow()
    if (stage === 'fog') {
      this.resetFog()
      this.compose()
    } else if (stage === 'playing') {
      if (animate) {
        this.play()
        return
      }
      this.resetFog()
      this.drawTo(this.progT(progress))
      this.compose()
    } else if (stage === 'done') {
      this.resetFog()
      this.drawAllInstant()
      this.compose()
    } else if (stage === 'refog') {
      this.resetFog()
      this.drawAllInstant()
      if (animate) {
        this.refogAnim(0.9, null)
        return
      }
      this.fadeMask(0.9)
      this.compose()
    }
  }

  /** 보낸 사람이 닦은 순서와 속도 그대로 처음부터 재생한다. */
  play() {
    cancelAnimationFrame(this.anim)
    this.finished = false
    this.resetFog()
    this.compose()
    this.clearGlow()
    const ev = this.events()
    if (!ev.length) {
      this.finish()
      return
    }
    let i = 0
    const t0 = performance.now() + PLAY_DELAY
    const step = (now: number) => {
      if (this.dead) return
      const el = now - t0
      let last: (typeof ev)[number] | null = null
      while (i < ev.length && ev[i].T <= el) {
        this.paintPoint(ev[i].si, ev[i].pi)
        last = ev[i]
        i++
      }
      if (last) {
        this.compose()
        const s = this.strokes[last.si]
        if (last.pi < s.pts.length - 1) this.glow(s.pts[last.pi])
        else this.clearGlow()
      }
      if (i >= ev.length) {
        this.clearGlow()
        this.finish()
        return
      }
      this.anim = requestAnimationFrame(step)
    }
    this.anim = requestAnimationFrame(step)
  }

  // ── 쓰기 ──────────────────────────────────────────────

  pointerDown(clientX: number, clientY: number, penW: number): boolean {
    if (this.busy || this.cur) return false
    const p = this.pt(clientX, clientY)
    const now = performance.now()
    const n = this.strokes.length
    let start = 0
    if (n) {
      // 획 사이 쉬는 시간은 120~1200ms로 잘라 기록한다 (오래 멈췄다 써도 재생이 늘어지지 않게).
      const L = this.strokes[n - 1]
      const gap = Math.round(Math.min(1200, Math.max(120, now - (this.lastUp || now))))
      start = L.start + L.pts[L.pts.length - 1].t + gap
    }
    this.cur = { w: penW, start, pts: [{ x: p.x, y: p.y, t: 0 }] }
    this.t0 = now
    this.strokes.push(this.cur)
    this.paintPoint(n, 0)
    this.compose()
    if (n === 0) this.handlers.onEmptyChange?.(false)
    return true
  }

  pointerMove(clientX: number, clientY: number) {
    if (!this.cur) return
    const p = this.pt(clientX, clientY)
    const pts = this.cur.pts
    const L = pts[pts.length - 1]
    if (Math.hypot(p.x - L.x, p.y - L.y) < 2) return
    pts.push({ x: p.x, y: p.y, t: Math.round(performance.now() - this.t0) })
    this.paintSeg(this.strokes.length - 1, pts.length - 1)
    this.compose()
  }

  pointerUp() {
    if (!this.cur) return
    const si = this.strokes.length - 1
    this.cur = null
    this.endStroke(si)
    this.compose()
    this.lastUp = performance.now()
    this.emitChange()
  }

  /** 마지막 획을 빼고 전부 다시 그린다. */
  undo() {
    if (this.busy || this.cur || !this.strokes.length) return
    this.strokes.pop()
    this.resetFog()
    this.drawAllInstant()
    this.compose()
    this.emitChange()
    this.handlers.onEmptyChange?.(this.strokes.length === 0)
  }

  /** "다시 김 서리게": 김이 차오른 뒤 획을 비운다. */
  clear() {
    if (this.busy || this.cur || !this.strokes.length) return
    this.busy = true
    this.refogAnim(1, () => {
      this.strokes = []
      this.resetFog()
      this.compose()
      this.busy = false
      this.emitChange()
      this.handlers.onEmptyChange?.(true)
    })
  }

  // ── 내부 ──────────────────────────────────────────────

  private emitChange() {
    this.handlers.onChange?.(this.snapshot())
  }

  private finish() {
    this.finished = true
    this.handlers.onDone?.()
  }

  private makeFog(pw: number, ph: number): HTMLCanvasElement {
    const c = document.createElement('canvas')
    c.width = pw
    c.height = ph
    const x = c.getContext('2d')!
    x.setTransform(this.dpr, 0, 0, this.dpr, 0, 0)
    const W = this.W
    const H = this.H
    const R = rng(77)
    x.fillStyle = 'rgba(206,222,238,0.8)'
    x.fillRect(0, 0, W, H)
    const area = (W * H) / (VW * VH)
    const blobs = Math.round(170 * area) + 12
    for (let i = 0; i < blobs; i++) {
      const px = R() * W
      const py = R() * H
      const r = (12 + R() * 46) * Math.max(0.35, this.sc)
      const g = x.createRadialGradient(px, py, 0, px, py, r)
      const light = R() < 0.6
      g.addColorStop(0, light ? 'rgba(255,255,255,0.11)' : 'rgba(140,168,200,0.09)')
      g.addColorStop(1, 'rgba(255,255,255,0)')
      x.fillStyle = g
      x.fillRect(px - r, py - r, 2 * r, 2 * r)
    }
    const beads = Math.round(1700 * area) + 40
    for (let i = 0; i < beads; i++) {
      const px = R() * W
      const py = R() * H
      const r = (0.3 + R() * R() * 1.4) * Math.max(0.5, this.sc)
      x.fillStyle = 'rgba(255,255,255,' + (0.12 + R() * 0.32).toFixed(2) + ')'
      x.beginPath()
      x.arc(px, py, r, 0, TAU)
      x.fill()
    }
    const v = x.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.max(W, H) * 0.75)
    v.addColorStop(0, 'rgba(255,255,255,0)')
    v.addColorStop(1, 'rgba(238,245,252,0.32)')
    x.fillStyle = v
    x.fillRect(0, 0, W, H)
    return c
  }

  /** 가상 좌표 → 유리 위 좌표 */
  private P(p: { x: number; y: number }): XY {
    return [this.ox + p.x * this.sc, this.oy + p.y * this.sc]
  }

  /** 화면 좌표 → 가상 좌표 (소수 첫째 자리) */
  private pt(clientX: number, clientY: number): { x: number; y: number } {
    const r = this.cg.getBoundingClientRect()
    const lx = (clientX - r.left) * (this.W / (r.width || 1))
    const ly = (clientY - r.top) * (this.H / (r.height || 1))
    return {
      x: Math.round(((lx - this.ox) / this.sc) * 10) / 10,
      y: Math.round(((ly - this.oy) / this.sc) * 10) / 10,
    }
  }

  private compose() {
    const x = this.fx
    x.save()
    x.setTransform(1, 0, 0, 1, 0, 0)
    x.globalCompositeOperation = 'source-over'
    x.globalAlpha = 1
    x.clearRect(0, 0, this.cf.width, this.cf.height)
    x.drawImage(this.fogImg, 0, 0)
    x.globalCompositeOperation = 'destination-out'
    x.drawImage(this.mask, 0, 0)
    // 닦인 자리로 보이는 창밖 풍경을 조금 어둡게 눌러 글씨와 김의 대비를 키운다.
    x.globalCompositeOperation = 'destination-over'
    x.fillStyle = 'rgba(8,18,38,0.3)'
    x.fillRect(0, 0, this.cf.width, this.cf.height)
    x.restore()
  }

  private resetFog() {
    for (const [x, c] of [
      [this.mx, this.mask],
      [this.dx, this.cd],
    ] as const) {
      x.save()
      x.setTransform(1, 0, 0, 1, 0, 0)
      x.clearRect(0, 0, c.width, c.height)
      x.restore()
    }
  }

  private fadeMask(a: number) {
    ;(
      [
        [this.mx, this.mask, a],
        [this.dx, this.cd, a * 1.1],
      ] as const
    ).forEach(([x, c, alpha]) => {
      x.save()
      x.setTransform(1, 0, 0, 1, 0, 0)
      x.globalCompositeOperation = 'destination-out'
      x.globalAlpha = Math.min(1, alpha)
      x.fillStyle = '#000'
      x.fillRect(0, 0, c.width, c.height)
      x.restore()
    })
  }

  private refogAnim(target: number, cb: (() => void) | null) {
    cancelAnimationFrame(this.anim)
    const n = REFOG_FRAMES
    const a = 1 - Math.pow(1 - Math.min(0.999, target), 1 / n)
    let k = 0
    const step = () => {
      if (this.dead) return
      this.fadeMask(a)
      this.compose()
      k++
      if (k < n) this.anim = requestAnimationFrame(step)
      else if (cb) cb()
    }
    this.anim = requestAnimationFrame(step)
  }

  private wipe(a: StrokePoint, b: StrokePoint, w: number) {
    const x = this.mx
    const A = this.P(a)
    const B = this.P(b)
    x.save()
    x.lineCap = 'round'
    x.lineJoin = 'round'
    x.strokeStyle = '#000'
    x.lineWidth = w * this.sc
    x.shadowColor = '#000'
    x.shadowBlur = Math.max(1, 3.2 * this.sc) * this.dpr
    x.beginPath()
    x.moveTo(A[0], A[1])
    x.lineTo(B[0] + 0.01, B[1])
    x.stroke()
    x.restore()
  }

  private drop(x0: number, y0: number, r: number) {
    const c = this.dx
    c.save()
    c.fillStyle = 'rgba(8,18,38,0.26)'
    c.beginPath()
    c.arc(x0 + r * 0.25, y0 + r * 0.35, r, 0, TAU)
    c.fill()
    const g = c.createRadialGradient(x0 - r * 0.3, y0 - r * 0.3, r * 0.1, x0, y0, r)
    g.addColorStop(0, 'rgba(255,255,255,0.10)')
    g.addColorStop(0.72, 'rgba(220,235,250,0.2)')
    g.addColorStop(1, 'rgba(255,255,255,0.7)')
    c.fillStyle = g
    c.beginPath()
    c.arc(x0, y0, r, 0, TAU)
    c.fill()
    c.fillStyle = 'rgba(255,255,255,0.92)'
    c.beginPath()
    c.arc(x0 - r * 0.35, y0 - r * 0.38, Math.max(0.45, r * 0.28), 0, TAU)
    c.fill()
    c.restore()
  }

  private paintSeg(si: number, pi: number) {
    const s = this.strokes[si]
    const a = s.pts[pi - 1]
    const b = s.pts[pi]
    this.wipe(a, b, s.w)
    // 획 가장자리에 확률로 물방울이 맺힌다.
    const R = rng(si * 1009 + pi * 7 + 3)
    if (R() > 0.5) return
    const A = this.P(a)
    const B = this.P(b)
    const dx = B[0] - A[0]
    const dy = B[1] - A[1]
    const L = Math.hypot(dx, dy) || 1
    const nx = -dy / L
    const ny = dx / L
    const side = R() < 0.5 ? -1 : 1
    const u = R()
    const dist = (s.w / 2) * this.sc + (0.6 + R() * 2.4) * this.sc
    const r = Math.max(0.45, (0.7 + R() * R() * 2.6) * this.sc)
    this.drop(A[0] + dx * u + nx * side * dist, A[1] + dy * u + ny * side * dist, r)
  }

  private paintPoint(si: number, pi: number) {
    const s = this.strokes[si]
    if (pi === 0) this.wipe(s.pts[0], s.pts[0], s.w)
    else this.paintSeg(si, pi)
    if (pi === s.pts.length - 1 && s !== this.cur) this.endStroke(si)
  }

  /** 획이 끝나면 끝에 물방울이 맺히고, 가끔 아래로 흘러내린 줄기가 생긴다. */
  private endStroke(si: number) {
    const s = this.strokes[si]
    if (!s || !s.pts.length) return
    const R = rng(si * 7919 + 11)
    const last = this.P(s.pts[s.pts.length - 1])
    if (R() < 0.6) {
      this.drop(
        last[0] + (R() - 0.5) * s.w * this.sc,
        last[1] + (s.w / 2 + 1.5) * this.sc,
        Math.max(0.6, (1.4 + R() * 1.4) * this.sc),
      )
    }
    const n = (R() < 0.45 ? 1 : 0) + (R() < 0.12 ? 1 : 0)
    for (let k = 0; k < n; k++) {
      const p = this.P(s.pts[Math.floor(R() * s.pts.length)])
      let x = p[0]
      const y = p[1] + (s.w / 2) * this.sc * 0.9
      const len = (12 + R() * 34) * this.sc
      const m = this.mx
      m.save()
      m.strokeStyle = '#000'
      m.lineCap = 'round'
      m.lineWidth = Math.max(0.8, 1.7 * this.sc)
      m.beginPath()
      m.moveTo(x, y)
      for (let j = 1; j <= 5; j++) {
        x += (R() - 0.5) * 1.4 * this.sc
        m.lineTo(x, y + (len * j) / 5)
      }
      m.stroke()
      m.restore()
      this.drop(x, y + len, Math.max(0.8, (1.8 + R() * 1.4) * this.sc))
    }
  }

  /** 재생 중 획 끝을 따라가는 손가락 빛 점 */
  private glow(p: StrokePoint) {
    const xy = this.P(p)
    const g = this.gx
    g.clearRect(0, 0, this.W, this.H)
    const k = Math.max(0.6, this.sc)
    const r = 17 * k
    const gr = g.createRadialGradient(xy[0], xy[1], 0, xy[0], xy[1], r)
    gr.addColorStop(0, 'rgba(255,252,236,0.95)')
    gr.addColorStop(0.3, 'rgba(255,226,150,0.55)')
    gr.addColorStop(1, 'rgba(245,196,81,0)')
    g.fillStyle = gr
    g.beginPath()
    g.arc(xy[0], xy[1], r, 0, TAU)
    g.fill()
    g.fillStyle = '#FFFDF4'
    g.beginPath()
    g.arc(xy[0], xy[1], 2.6 * k, 0, TAU)
    g.fill()
  }

  private clearGlow() {
    this.gx.clearRect(0, 0, this.W, this.H)
  }

  private events() {
    const ev: { si: number; pi: number; T: number }[] = []
    this.strokes.forEach((s, si) => s.pts.forEach((p, pi) => ev.push({ si, pi, T: s.start + p.t })))
    return ev
  }

  private progT(progress: number) {
    const ev = this.events()
    if (!ev.length) return 0
    return ev[ev.length - 1].T * Math.max(0, Math.min(1, progress))
  }

  private drawTo(T: number) {
    let last: { si: number; pi: number } | null = null
    for (const e of this.events()) {
      if (e.T > T) break
      this.paintPoint(e.si, e.pi)
      last = e
    }
    if (last) {
      const s = this.strokes[last.si]
      if (last.pi < s.pts.length - 1) this.glow(s.pts[last.pi])
    }
  }

  private drawAllInstant() {
    this.strokes.forEach((s, si) => {
      for (let pi = 0; pi < s.pts.length; pi++) this.paintPoint(si, pi)
    })
  }
}
