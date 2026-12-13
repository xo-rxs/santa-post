// 편지 본문 = 획 데이터. 형식은 docs/02-design-handoff.md 참고.
// 좌표는 342×430 가상 좌표계이고, 실제 유리 크기에는 배율만 바꿔 그린다.

export const VW = 342
export const VH = 430

export const PEN = { thin: 7, thick: 15 } as const
export type Pen = keyof typeof PEN

export type StrokePoint = {
  x: number
  y: number
  /** 이 획 시작부터 ms */
  t: number
}

export type Stroke = {
  /** 굵기 (가상 좌표계 기준) */
  w: number
  /** 첫 획 시작부터 이 획 시작까지 ms */
  start: number
  pts: StrokePoint[]
}

export type Letter = Stroke[]

/** 시드 고정 난수(xorshift). 물방울이 재생할 때도 같은 자리에 맺히게 한다. */
export function rng(seed: number): () => number {
  let s = (seed * 2654435761) >>> 0
  if (!s) s = 1
  return () => {
    s ^= s << 13
    s >>>= 0
    s ^= s >>> 17
    s ^= s << 5
    s >>>= 0
    return s / 4294967296
  }
}

export function cloneLetter(letter: Letter): Letter {
  return letter.map((s) => ({ w: s.w, start: s.start, pts: s.pts.map((p) => ({ x: p.x, y: p.y, t: p.t })) }))
}

/** 저장·전송용: 좌표를 정수로 반올림한다. */
export function serializeLetter(letter: Letter): Letter {
  return letter.map((s) => ({
    w: s.w,
    start: s.start,
    pts: s.pts.map((p) => ({ x: Math.round(p.x), y: Math.round(p.y), t: p.t })),
  }))
}
