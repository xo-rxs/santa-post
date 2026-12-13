// 읽기 화면 하단 재생 바: 곡 이름과 재생 표시.
// 시안 design/source/Music.dc.html의 mode="bar".

import { useEffect, useRef } from 'react'
import { barHeight, useMusicBox } from './musicBox'
import { sequenceOf, titleOf, type MusicChoice } from './songs'
import './Music.css'

type Props = {
  /** 편지에 저장된 음악 선택 */
  music: MusicChoice
  /** 바뀌면 재생을 시작하거나 멈춘다 (편지 재생과 함께 틀 때). 버튼으로도 따로 켜고 끌 수 있다. */
  playing?: boolean
  /** 소리 없이 표시만 움직인다 */
  silent?: boolean
  width?: number
}

const PLAY = 'M7 5v14l12-7Z'
const PAUSE = 'M7 5h4v14H7zM13 5h4v14h-4z'

export default function MusicBar({ music, playing: want = false, silent = false, width }: Props) {
  const { playing, beat, play, stop } = useMusicBox(silent)
  const on = playing !== null

  const latest = useRef(music)
  useEffect(() => {
    latest.current = music
  })
  const start = () => {
    const m = latest.current
    play(m.song, sequenceOf(m.song, m.melody))
  }

  useEffect(() => {
    if (want) start()
    else stop()
    // 재생 여부가 바뀔 때만 반응한다. 곡은 그 시점의 값을 읽는다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [want])

  return (
    <div className="music music-bar" style={{ width }}>
      <button type="button" className="music-bar-toggle" aria-label={on ? '음악 멈추기' : '음악 재생'} onClick={() => (on ? stop() : start())}>
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
          <path d={on ? PAUSE : PLAY} />
        </svg>
      </button>
      <div className="music-bar-text">
        <span className="music-bar-title">{titleOf(music.song)}</span>
        <span className="music-bar-sub">{on ? '오르골 · 재생 중' : '오르골 · 멈춤'}</span>
      </div>
      <span className="music-bars" aria-hidden="true" style={{ height: 22, flex: 'none', opacity: on ? 1 : 0.35 }}>
        {[0, 1, 2, 3].map((k) => (
          <span key={k} style={{ height: barHeight(on, beat, k) }} />
        ))}
      </span>
    </div>
  )
}
