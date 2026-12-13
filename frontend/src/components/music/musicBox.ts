// 오르골 소리. 음원 파일 없이 WebAudio 사인파 3개(기음, 2배, 3.01배)에 지수 감쇠를 줘서 만든다.
// 시안 design/source/Music.dc.html의 ping()/play()를 옮겼다.

import { useCallback, useEffect, useRef, useState } from 'react'
import type { Sequence } from './songs'

/** 한 음이 울리는 길이(초) */
const RING = 1.5
/** 곡이 한 바퀴 돌고 다시 시작하기 전 쉬는 시간(ms) */
const LOOP_GAP = 900
/** [배음 배수, 음량] */
const PARTIALS: [number, number][] = [
  [1, 0.22],
  [2, 0.06],
  [3.01, 0.035],
]

let shared: AudioContext | null = null

function audio(): AudioContext | null {
  if (!shared) {
    const A = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!A) return null
    try {
      shared = new A()
    } catch {
      return null
    }
  }
  if (shared.state === 'suspended') shared.resume().catch(() => {})
  return shared
}

// 브라우저(특히 iOS Safari)는 사용자 조작 안에서만 소리를 켤 수 있다.
// 버튼을 누른 뒤 한 박자 늦게 재생이 시작돼도 소리가 나도록, 첫 조작 때 미리 켜 둔다.
if (typeof document !== 'undefined') {
  const unlock = () => {
    const ac = audio()
    if (ac?.state === 'running') {
      document.removeEventListener('pointerdown', unlock)
      document.removeEventListener('keydown', unlock)
    }
  }
  document.addEventListener('pointerdown', unlock)
  document.addEventListener('keydown', unlock)
}

/** 오르골 한 음 */
export function ping(midi: number, dur = RING) {
  const ac = audio()
  if (!ac) return
  const t = ac.currentTime + 0.01
  const f = 440 * Math.pow(2, (midi - 69) / 12)
  for (const [mult, vol] of PARTIALS) {
    const o = ac.createOscillator()
    const g = ac.createGain()
    const d = dur / mult
    o.type = 'sine'
    o.frequency.value = f * mult
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(vol, t + 0.006)
    g.gain.exponentialRampToValueAtTime(0.0001, t + d)
    o.connect(g)
    g.connect(ac.destination)
    o.start(t)
    o.stop(t + d + 0.05)
  }
}

/**
 * 곡을 반복 재생한다.
 * playing: 재생 중인 곡 id(없으면 null), beat: 음이 울릴 때마다 1씩 오른다(재생 표시용).
 * silent면 소리 없이 박자만 돈다.
 */
export function useMusicBox(silent = false) {
  const [playing, setPlaying] = useState<string | null>(null)
  const [beat, setBeat] = useState(0)
  const timer = useRef(0)
  const mute = useRef(silent)
  useEffect(() => {
    mute.current = silent
  }, [silent])

  const stop = useCallback(() => {
    clearTimeout(timer.current)
    setPlaying(null)
  }, [])

  const play = useCallback((id: string, seq: Sequence) => {
    clearTimeout(timer.current)
    if (!seq.notes.length) {
      setPlaying(null)
      return
    }
    let i = 0
    const step = () => {
      const n = seq.notes[i % seq.notes.length]
      if (!mute.current) ping(n[0])
      setBeat((b) => b + 1)
      i++
      const gap = i % seq.notes.length === 0 ? LOOP_GAP : 0
      timer.current = window.setTimeout(step, n[1] * seq.tempo * 1000 + gap)
    }
    setPlaying(id)
    step()
  }, [])

  useEffect(() => () => clearTimeout(timer.current), [])

  return { playing, beat, play, stop }
}

/** 재생 표시 막대 높이(px). 박자에 맞춰 들쭉날쭉 움직인다. */
export function barHeight(playing: boolean, beat: number, k: number) {
  return playing ? 6 + ((beat * 7 + k * 5) % 4) * 5 : 6
}
