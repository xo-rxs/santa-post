import type * as T from 'three'

export type SceneName = 'sleigh' | 'santa' | 'mailbox' | 'postoffice' | 'globe' | 'arrival'

/** 장면이 매 프레임 읽는 값. 바뀌어도 장면을 다시 만들지 않는다. */
export type LiveParams = {
  /** 지구본: loading(북극 적재 중) / flight(비행 중) */
  mode: 'loading' | 'flight'
  /** 지구본 비행 진행도 0~1 */
  progress: number
  /** 지구본: 카메라가 썰매를 따라간다 */
  follow: boolean
}

/** 지구본의 기본 배율. 화면에 그리는 크기 = GLOBE_K0 × zoom × (손으로 확대한 배율) */
export const GLOBE_K0 = 1.06
/** 손으로 확대·축소해도 지구본이 이 배율 안에 머문다. */
export const GLOBE_K_MIN = 0.82
export const GLOBE_K_MAX = 3.2

/** 드래그로 돌리고 확대한 값. Scene3D 부품이 쓰고 장면이 읽는다. */
export type SceneInput = {
  ux: number
  uy: number
  /** 지구본: 손으로 확대한 배율 (1이 처음 크기). 썰매를 따라가는 동안에는 장면이 1로 되돌린다. */
  uz: number
  dragging: boolean
  /** 마지막으로 만진 시각(장면 시간 기준 초) */
  touched?: number
}

export type BuildOptions = {
  /** CSS 픽셀 크기 */
  w: number
  h: number
  /** 산타: reveal(손 흔듦) / secret(뒤돌아섬) */
  variant: 'reveal' | 'secret'
  /** 썰매: 달 추가 */
  moon: boolean
  /** 지구본: 받는 사람 집 위치 */
  homeLat: number
  homeLon: number
  /** 지구본: 크기 배율 (1이 기본) */
  zoom: number
  /** 지구본: 내려다보는 기울기(도). 클수록 북극이 화면 가운데로 온다 */
  tilt: number
  /** 지구본: 썰매에 실린 편지 수(1 이상). 짐 크기가 이 수를 따른다. null이면 기본 모습 */
  letters: number | null
  live: () => LiveParams
  input: SceneInput
}

export type BuiltScene = {
  scene: T.Scene
  cam: T.PerspectiveCamera
  /** t: 장면 시간(초), dt: 지난 프레임부터 흐른 시간. dt가 0이면 정지 자세로 바로 맞춘다. */
  update?: (t: number, dt: number) => void
  /** 3D 뒤에 그리는 2D (pr: 기기 픽셀 배율) */
  back?: (ctx: CanvasRenderingContext2D, pw: number, ph: number, pr: number) => void
  /** 3D 위에 그리는 2D */
  over?: (ctx: CanvasRenderingContext2D, pw: number, ph: number, pr: number) => void
  /** 가장자리를 둥글게 흐리는 마스크: [중심x, 중심y, 반경x, 반경y, 안쪽 비율] (화면 비율) */
  fade?: [number, number, number, number, number]
}
