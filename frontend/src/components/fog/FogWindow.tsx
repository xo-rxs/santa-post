// 김 서린 창문. 시안 design/source/FogWindow.dc.html을 옮겼다.
// 나무 창틀 안에 층이 다섯 겹: 창밖 풍경(3D) → 눈 → 김 → 물방울 → 손가락 빛 점.

import { useEffect, useRef, useState, type PointerEvent } from 'react'
import Snow from '../Snow'
import VillageView from '../scene3d/VillageView'
import { FogEngine, type FogStage } from './FogEngine'
import { PEN, type Letter, type Pen } from './strokes'
import './FogWindow.css'

export type FogWindowMode = 'write' | 'play' | 'thumb'

type Props = {
  /** write: 직접 닦기 / play: 재생 / thumb: 작은 썸네일 */
  mode?: FogWindowMode
  /** 창틀을 포함한 바깥 크기 */
  width?: number
  height?: number
  /**
   * write: 처음에 닦여 있을 획 (마운트할 때만 읽는다. 바꾸려면 key로 다시 마운트).
   * play·thumb: 보여줄 편지.
   */
  strokes?: Letter
  /** write: 획이 끝나거나 되돌리기·지우기를 할 때마다 저장용 획 데이터를 넘긴다. */
  onChange?: (letter: Letter) => void
  /** play·thumb: 김 서림 → 재생 중 → 완성 → 다시 김 서림 */
  stage?: FogStage
  /** stage가 playing인 정지 화면에서 얼마나 쓰였는지 0~1 */
  progress?: number
  /** 값이 바뀌면 처음부터 다시 재생한다 (stage가 playing일 때) */
  playToken?: number
  /** 재생이 끝났을 때 */
  onDone?: () => void
}

const NO_STROKES: Letter = []

export default function FogWindow({
  mode = 'write',
  width = 342,
  height = 430,
  strokes = NO_STROKES,
  onChange,
  stage = 'fog',
  progress = 0.5,
  playToken = 0,
  onDone,
}: Props) {
  const thumb = mode === 'thumb'
  const write = mode === 'write'
  const pad = thumb ? 5 : 14
  const padB = thumb ? 9 : 24
  const W = width - 2 * pad
  const H = height - pad - padB
  const rad = thumb ? 12 : 20
  const grad = thumb ? 5 : 8

  const fogRef = useRef<HTMLCanvasElement>(null)
  const dropRef = useRef<HTMLCanvasElement>(null)
  const glowRef = useRef<HTMLCanvasElement>(null)
  const engine = useRef<FogEngine | null>(null)
  const [pen, setPen] = useState<Pen>('thick')
  const [empty, setEmpty] = useState(strokes.length === 0)

  // 엔진은 한 번 만들어 두고, 콜백은 항상 최신 것을 부른다.
  const handlers = useRef({ onChange, onDone })
  useEffect(() => {
    handlers.current = { onChange, onDone }
  })

  const latest = useRef({ strokes, stage, progress, playToken })
  useEffect(() => {
    latest.current = { strokes, stage, progress, playToken }
  })
  const prev = useRef({ stage, playToken })

  // 재생·썸네일은 편지가 바뀌면 다시 만든다. 쓰기는 처음 획만 읽는다.
  const shown = write ? null : strokes

  useEffect(() => {
    const f = fogRef.current
    const d = dropRef.current
    const g = glowRef.current
    if (!f || !d || !g) return
    const e = new FogEngine(f, d, g, W, H)
    e.handlers = {
      onEmptyChange: setEmpty,
      onChange: (l) => handlers.current.onChange?.(l),
      onDone: () => handlers.current.onDone?.(),
    }
    const now = latest.current
    e.setStrokes(now.strokes)
    if (write) {
      e.showWritten()
      setEmpty(now.strokes.length === 0)
    } else {
      // 정지 화면으로 시작한다. 재생은 playToken이 바뀔 때 시작.
      e.applyStage(now.stage, now.stage === 'playing' && now.playToken > 0, now.progress)
    }
    prev.current = { stage: now.stage, playToken: now.playToken }
    engine.current = e
    return () => {
      e.dispose()
      engine.current = null
    }
  }, [write, W, H, shown])

  useEffect(() => {
    const e = engine.current
    const pp = prev.current
    prev.current = { stage, playToken }
    if (!e || write) return
    if (pp.playToken !== playToken && stage === 'playing') {
      e.play()
      return
    }
    if (pp.stage !== stage) {
      // 재생이 끝나 완성으로 넘어온 경우에는 이미 다 그려져 있다.
      if (pp.stage === 'playing' && stage === 'done' && e.finished) return
      e.applyStage(stage, true, latest.current.progress)
    }
  }, [write, stage, playToken])

  const onDown = (ev: PointerEvent<HTMLCanvasElement>) => {
    if (!write || !engine.current) return
    ev.preventDefault()
    if (!engine.current.pointerDown(ev.clientX, ev.clientY, PEN[pen])) return
    try {
      ev.currentTarget.setPointerCapture(ev.pointerId)
    } catch {
      // 포인터 캡처를 못 해도 쓰는 데는 지장이 없다.
    }
  }
  const onMove = (ev: PointerEvent<HTMLCanvasElement>) => engine.current?.pointerMove(ev.clientX, ev.clientY)
  const onUp = () => engine.current?.pointerUp()

  return (
    <div className="fogwin" style={{ width }}>
      <div
        className="fogwin-frame"
        style={{ width, height, padding: `${pad}px ${pad}px ${padB}px`, borderRadius: rad }}
      >
        <div className="fogwin-sill" aria-hidden="true" style={{ height: padB, borderRadius: `0 0 ${rad}px ${rad}px` }} />

        <div className="fogwin-glass" style={{ width: W, height: H, borderRadius: grad }}>
          <div className="fogwin-layer">
            <VillageView variant="window" width={W} height={H} />
          </div>
          {!thumb && (
            <div className="fogwin-layer">
              <Snow width={W} height={H} count={34} />
            </div>
          )}

          <canvas ref={fogRef} className="fogwin-canvas" aria-hidden="true" />
          <canvas ref={dropRef} className="fogwin-canvas" aria-hidden="true" />

          {write && empty && (
            <div className="fogwin-guide" aria-hidden="true">
              <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                <path d="M8 13V5.5a1.5 1.5 0 0 1 3 0V12" />
                <path d="M11 11.5V10a1.5 1.5 0 0 1 3 0v2" />
                <path d="M14 11.5a1.5 1.5 0 0 1 3 0V13" />
                <path d="M17 12.5a1.5 1.5 0 0 1 3 0V16a6 6 0 0 1-6 6h-2a6 6 0 0 1-5-2.7L4.3 15.5a1.5 1.5 0 0 1 2.4-1.8L8 15" />
              </svg>
              <span>여기를 문질러 보세요</span>
            </div>
          )}

          <canvas
            ref={glowRef}
            className={`fogwin-canvas${write ? ' is-write' : ''}`}
            role="img"
            aria-label={write ? '김 서린 유리창. 손가락으로 문질러 글씨를 써요' : '김 서린 유리창에 쓴 손글씨 편지'}
            onPointerDown={onDown}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={onUp}
          />
          <div className="fogwin-inner-shadow" aria-hidden="true" style={{ borderRadius: grad }} />
        </div>

        {/* 창턱에 쌓인 눈 */}
        <svg className="fogwin-sill-snow" aria-hidden="true" width={width} height="10" viewBox="0 0 342 10" preserveAspectRatio="none" style={{ bottom: padB - 5 }}>
          <path d="M8 10 V6 Q22 1 40 5 T84 4 T130 6 T176 3 T222 6 T268 4 T312 5 Q326 3 334 6 V10 Z" fill="#EEF2F8" />
        </svg>
      </div>

      {write && (
        <div className="fogwin-tools" role="toolbar" aria-label="창문 도구">
          <div className="fogwin-pens" role="group" aria-label="손가락 굵기">
            <button type="button" className="fogwin-pen" aria-pressed={pen === 'thin'} onClick={() => setPen('thin')}>
              <span className="fogwin-pen-dot" aria-hidden="true" style={{ width: 6, height: 6 }} />
              가는
            </button>
            <button type="button" className="fogwin-pen" aria-pressed={pen === 'thick'} onClick={() => setPen('thick')}>
              <span className="fogwin-pen-dot" aria-hidden="true" style={{ width: 13, height: 13 }} />
              굵은
            </button>
          </div>
          <button type="button" className="fogwin-tool" aria-label="한 획 되돌리기" disabled={empty} onClick={() => engine.current?.undo()}>
            <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 14 4 9l5-5" />
              <path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" />
            </svg>
          </button>
          <button type="button" className="fogwin-tool is-wide" disabled={empty} onClick={() => engine.current?.clear()}>
            <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
              <path d="M3 3v5h5" />
            </svg>
            다시 김 서리게
          </button>
        </div>
      )}
    </div>
  )
}
