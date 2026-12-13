import { useEffect, useRef } from 'react'
import { drawSky } from './sky'
import type { VillageVariant } from './villageScene'

type Props = {
  variant: VillageVariant
  width: number
  height: number
}

/** 눈 내린 밤 마을 정지 장면. three는 처음 쓸 때 따로 불러온다. */
export default function VillageView({ variant, width, height }: Props) {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const c = ref.current
    if (!c) return
    let dead = false
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    c.width = Math.round(width * dpr)
    c.height = Math.round(height * dpr)
    const ctx = c.getContext('2d')
    if (!ctx) return
    // 3D가 준비되기 전이나 WebGL을 못 쓸 때는 밤하늘만 보인다.
    if (variant === 'window') drawSky(ctx, c.width, c.height)
    import('./villageScene')
      .then((m) => {
        if (dead) return
        const img = m.renderVillage(variant, c.width, c.height)
        ctx.clearRect(0, 0, c.width, c.height)
        ctx.drawImage(img, 0, 0)
      })
      .catch((e) => console.warn('3D 장면을 그리지 못했어요', e))
    return () => {
      dead = true
    }
  }, [variant, width, height])

  return (
    <canvas
      ref={ref}
      role="img"
      aria-label={variant === 'window' ? '창밖으로 보이는 눈 내린 밤 마을' : '눈 내린 밤 마을 3D 모델'}
      style={{ display: 'block', width, height }}
    />
  )
}
