/** 창밖 밤하늘 배경(2D). 3D를 못 그릴 때의 대체 화면으로도 쓴다. */
export function drawSky(ctx: CanvasRenderingContext2D, pw: number, ph: number) {
  const gr = ctx.createLinearGradient(0, 0, 0, ph)
  gr.addColorStop(0, '#061029')
  gr.addColorStop(0.62, '#15315F')
  gr.addColorStop(1, '#1E3D70')
  ctx.fillStyle = gr
  ctx.fillRect(0, 0, pw, ph)
  let s = 20261225
  const R = () => {
    s ^= s << 13
    s >>>= 0
    s ^= s >>> 17
    s ^= s << 5
    s >>>= 0
    return s / 4294967296
  }
  for (let i = 0; i < 46; i++) {
    const x = R() * pw
    const y = R() * ph * 0.6
    const r = (0.5 + R() * 1.1) * (pw / 314)
    ctx.globalAlpha = 0.35 + R() * 0.6
    ctx.fillStyle = '#F6F2EA'
    ctx.beginPath()
    ctx.arc(x, y, r, 0, 6.2832)
    ctx.fill()
  }
  ctx.globalAlpha = 1
}
