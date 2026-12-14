// 짧은 글 쪽지. 시안 design/source/Note.dc.html을 옮겼다.
// 쓰는 사람은 창문 아래 입력칸(NoteInput)에 적고, 받는 사람은 재생이 끝난 뒤 종이 쪽지(NoteCard)로 본다.
// 시안은 30·50·100자를 비교했고(NoteSamples) 화면은 100자를 쓴다. 서버도 100자까지만 받는다.

import { useId } from 'react'
import './Note.css'

export const NOTE_LIMIT = 100

type InputProps = {
  value: string
  onChange: (value: string) => void
  limit?: number
  width?: number
}

export function NoteInput({ value, onChange, limit = NOTE_LIMIT, width = 342 }: InputProps) {
  const id = useId()
  // 시안의 높이 계산: 한 줄에 들어가는 글자 수로 줄 수를 어림한다.
  const perLine = Math.max(8, Math.floor((width - 32) / 15))
  const lines = Math.max(2, Math.ceil(limit / perLine) + (limit > 40 ? 1 : 0))
  return (
    <div className="note-input" style={{ width }}>
      <div className="note-input-head">
        <label htmlFor={id}>짧은 글</label>
        <span className={value.length >= limit ? 'is-full' : undefined}>
          {value.length} / {limit}
        </span>
      </div>
      <textarea
        id={id}
        value={value}
        maxLength={limit}
        placeholder="창문 아래에 끼워 둘 쪽지를 적어보세요"
        onChange={(e) => onChange(e.target.value.slice(0, limit))}
        style={{ height: lines * 24 + 30 }}
      />
    </div>
  )
}

export function NoteCard({ text, width = 342 }: { text: string; width?: number }) {
  return (
    <div className="note-card" style={{ width }}>
      <span className="note-card-tape" aria-hidden="true" />
      <span className="note-card-label">창문 아래 끼워 둔 쪽지</span>
      <p>{text}</p>
    </div>
  )
}
