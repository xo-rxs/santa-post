// 3D 장면을 코드로 조립하는 도구 모음. 시안 design/source/Scene3D.dc.html의 build() 앞부분을 옮겼다.
// 모델 파일 없이 전부 기본 도형이다. three는 0.149.0 고정 (색공간 API가 r149 기준).

import * as T from 'three'

export type Vec3 = [number, number, number]
type Mat = number | T.Material

export const C = {
  red: 0xe5484d,
  redD: 0xb93840,
  gold: 0xf5c451,
  snow: 0xf6f2ea,
  ice: 0xdce4f0,
  navy: 0x081226,
  blue: 0x13306b,
  wall: 0x2c4e96,
  skin: 0xf2c9a0,
  fur: 0xa87650,
  furL: 0xddbb93,
  antler: 0xead7ae,
  dark: 0x2a1a10,
  wood: 0x5e3c25,
  pine: 0x1e6157,
} as const

export type HouseOpts = {
  w: number
  d: number
  h: number
  rh: number
  wall: number
  roof: number
  snowK?: number
  door?: boolean
  doorX?: number
  win?: [number, number][]
  ws?: number
  sideWin?: boolean
  chim?: boolean
  chimC?: number
}

export type LightOpts = {
  sky?: number
  ground?: number
  hemi?: number
  keyC?: number
  key?: number
  keyP?: Vec3
  target?: Vec3
  shadow?: number
  rimC?: number
  rim?: number
  rimP?: Vec3
}

export type Kit = ReturnType<typeof createKit>

export function createKit() {
  const PI = Math.PI
  const mats = new Map<string, T.MeshStandardMaterial>()
  const M = (c: number, o?: T.MeshStandardMaterialParameters) => {
    const k = c + (o ? JSON.stringify(o) : '')
    let m = mats.get(k)
    if (!m) {
      m = new T.MeshStandardMaterial({ color: c, roughness: 0.78, metalness: 0, ...o })
      mats.set(k, m)
    }
    return m
  }
  const GOLD = M(C.gold, { emissive: C.gold, emissiveIntensity: 0.22, roughness: 0.5 })
  const LIT = M(0xffd877, { emissive: 0xf5c451, emissiveIntensity: 1 })
  const G = {
    sph: new T.SphereGeometry(1, 28, 20),
    box: new T.BoxGeometry(1, 1, 1),
    cyl: new T.CylinderGeometry(1, 1, 1, 24),
    cone: new T.ConeGeometry(1, 1, 24),
  }
  const V = (a: Vec3) => new T.Vector3(a[0], a[1], a[2])
  const UP = new T.Vector3(0, 1, 0)

  const put = (
    parent: T.Object3D,
    geo: T.BufferGeometry,
    mat: Mat,
    p?: Vec3 | null,
    s?: number | Vec3 | null,
    r?: Vec3,
  ) => {
    const m = new T.Mesh(geo, typeof mat === 'number' ? M(mat) : mat)
    if (p) m.position.set(p[0], p[1], p[2])
    if (s !== undefined && s !== null) {
      if (typeof s === 'number') m.scale.setScalar(s)
      else m.scale.set(s[0], s[1], s[2])
    }
    if (r) m.rotation.set(r[0], r[1], r[2])
    m.castShadow = true
    m.receiveShadow = true
    parent.add(m)
    return m
  }

  const group = (parent?: T.Object3D | null, p?: Vec3) => {
    const q = new T.Group()
    if (p) q.position.set(p[0], p[1], p[2])
    if (parent) parent.add(q)
    return q
  }

  const limb = (parent: T.Object3D, a: Vec3, b: Vec3, rad: number, mat: Mat) => {
    const d = V(b).sub(V(a))
    const len = d.length()
    const m = put(parent, new T.CapsuleGeometry(rad, len, 6, 14), mat, [
      (a[0] + b[0]) / 2,
      (a[1] + b[1]) / 2,
      (a[2] + b[2]) / 2,
    ])
    m.quaternion.setFromUnitVectors(UP, d.normalize())
    return m
  }

  const ring = (parent: T.Object3D, R: number, r: number, mat: Mat, p: Vec3, axis: Vec3) => {
    const m = put(parent, new T.TorusGeometry(R, r, 10, 30), mat, p)
    m.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), V(axis).normalize())
    return m
  }

  const tube = (parent: T.Object3D, pts: Vec3[], rad: number, mat: Mat, seg?: number) =>
    put(parent, new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(V)), seg || 28, rad, 8), mat)

  const prism = (hw: number, hh: number, depth: number, bev: number) => {
    const s = new T.Shape()
    s.moveTo(-hw, 0)
    s.lineTo(0, hh)
    s.lineTo(hw, 0)
    s.closePath()
    const q = new T.ExtrudeGeometry(s, {
      depth,
      bevelEnabled: true,
      bevelThickness: bev,
      bevelSize: bev,
      bevelSegments: 3,
    })
    q.translate(0, 0, -depth / 2)
    return q
  }

  let haloTex: T.CanvasTexture | null = null
  const halo = (parent: T.Object3D, p: Vec3, size: number, color: number, op?: number) => {
    if (!haloTex) {
      const c = document.createElement('canvas')
      c.width = c.height = 64
      const x = c.getContext('2d')!
      const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32)
      gr.addColorStop(0, 'rgba(255,255,255,1)')
      gr.addColorStop(0.3, 'rgba(255,255,255,0.4)')
      gr.addColorStop(1, 'rgba(255,255,255,0)')
      x.fillStyle = gr
      x.fillRect(0, 0, 64, 64)
      haloTex = new T.CanvasTexture(c)
    }
    const s = new T.Sprite(
      new T.SpriteMaterial({
        map: haloTex,
        color,
        transparent: true,
        opacity: op ?? 0.6,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
    )
    s.position.set(p[0], p[1], p[2])
    s.scale.setScalar(size)
    parent.add(s)
    return s
  }

  const lights = (sc: T.Scene, o: LightOpts) => {
    sc.add(new T.HemisphereLight(o.sky ?? 0xb4c8ff, o.ground ?? 0x1c2d62, o.hemi ?? 0.8))
    const key = new T.DirectionalLight(o.keyC ?? 0xfff2de, o.key ?? 1.2)
    const kp = o.keyP ?? [3, 6, 5]
    key.position.set(kp[0], kp[1], kp[2])
    if (o.target) {
      key.target.position.set(o.target[0], o.target[1], o.target[2])
      sc.add(key.target)
    }
    if (o.shadow) {
      key.castShadow = true
      key.shadow.mapSize.set(1024, 1024)
      const c = key.shadow.camera
      c.left = -o.shadow
      c.right = o.shadow
      c.top = o.shadow
      c.bottom = -o.shadow
      c.near = 0.5
      c.far = 40
      key.shadow.bias = -0.002
      key.shadow.normalBias = 0.02
      key.shadow.radius = 4
    }
    sc.add(key)
    const rim = new T.DirectionalLight(o.rimC ?? 0x7ba4ff, o.rim ?? 0.75)
    const rp = o.rimP ?? [-5, 3, -4]
    rim.position.set(rp[0], rp[1], rp[2])
    sc.add(rim)
  }

  const house = (o: HouseOpts) => {
    const h = group()
    const { w, d, rh } = o
    const wh = o.h
    const ov = 0.14
    const sk = o.snowK ?? 0.86
    put(h, G.box, o.wall, [0, wh / 2, 0], [w, wh, d])
    put(h, prism(w / 2 + ov, rh, d + ov * 2, 0.03), o.roof, [0, wh, 0])
    put(h, prism((w / 2 + ov) * sk, rh * sk, d + ov * 2 + 0.05, 0.07), C.snow, [0, wh + rh * (1 - sk) + 0.05, 0])
    const fz = d / 2 + 0.012
    if (o.door !== false) {
      put(h, G.box, C.wood, [o.doorX ?? 0, wh * 0.29, fz], [w * 0.19, wh * 0.58, 0.05])
      put(h, G.sph, GOLD, [(o.doorX ?? 0) + w * 0.055, wh * 0.3, fz + 0.035], 0.028)
    }
    ;(o.win || []).forEach((q) => {
      const ws = o.ws ?? 0.26
      put(h, G.box, C.snow, [q[0], q[1], fz - 0.005], [ws + 0.07, ws + 0.07, 0.04])
      put(h, G.box, LIT, [q[0], q[1], fz + 0.01], [ws, ws, 0.04])
      put(h, G.box, o.wall, [q[0], q[1], fz + 0.02], [0.03, ws, 0.03])
      halo(h, [q[0], q[1], fz + 0.12], ws * 4.2, 0xf5c451, 0.5)
    })
    if (o.sideWin) {
      ;[1, -1].forEach((x) => {
        put(h, G.box, LIT, [x * (w / 2 + 0.012), wh * 0.58, 0], [0.04, 0.24, 0.24])
      })
    }
    if (o.chim) {
      put(h, G.box, o.chimC ?? 0x8c4a3c, [w * 0.24, wh + rh * 0.72, -d * 0.12], [0.24, rh * 0.9, 0.24])
      put(h, G.box, C.snow, [w * 0.24, wh + rh * 1.2, -d * 0.12], [0.31, 0.09, 0.31])
    }
    return h
  }

  const pine = (sc: number) => {
    const p = group()
    put(p, G.cyl, C.wood, [0, 0.15, 0], [0.07, 0.3, 0.07])
    ;(
      [
        [0.5, 0.62, 0.55],
        [0.4, 0.55, 0.9],
        [0.28, 0.5, 1.22],
      ] as Vec3[]
    ).forEach((q) => {
      put(p, G.cone, C.pine, [0, q[2], 0], [q[0], q[1], q[0]])
      put(p, G.cone, C.snow, [0, q[2] + q[1] * 0.27, 0], [q[0] * 0.6, q[1] * 0.5, q[0] * 0.6])
    })
    p.scale.setScalar(sc)
    return p
  }

  const lamp = (parent: T.Object3D, p: Vec3) => {
    const l = group(parent, p)
    put(l, G.cyl, 0x0c1a33, [0, 0.65, 0], [0.035, 1.3, 0.035])
    put(l, G.sph, LIT, [0, 1.38, 0], 0.1)
    put(l, G.cone, 0x0c1a33, [0, 1.5, 0], [0.13, 0.1, 0.13])
    halo(l, [0, 1.38, 0.05], 1.5, 0xf5c451, 0.55)
    const pl = new T.PointLight(0xf5c451, 1.1, 4.5)
    pl.position.set(0, 1.3, 0.2)
    l.add(pl)
    return l
  }

  return { PI, UP, M, GOLD, LIT, G, V, put, group, limb, ring, tube, prism, halo, lights, house, pine, lamp }
}

/** 중심 c, 반폭·반높이 half인 영역이 화면에 꽉 차도록 dir 방향에서 카메라를 맞춘다. */
export function fitCamera(cam: T.PerspectiveCamera, c: Vec3, half: [number, number], dir: Vec3, fov: number) {
  cam.fov = fov
  const tv = Math.tan((fov * Math.PI) / 360)
  const dv = new T.Vector3(dir[0], dir[1], dir[2])
    .normalize()
    .multiplyScalar(1.1 * Math.max(half[1] / tv, half[0] / (tv * cam.aspect)))
  cam.position.set(c[0] + dv.x, c[1] + dv.y, c[2] + dv.z)
  cam.lookAt(c[0], c[1], c[2])
  cam.updateProjectionMatrix()
}

/** 시안과 같은 설정의 렌더러 (r149 색공간, 부드러운 그림자, 투명 배경). */
export function createRenderer(pw: number, ph: number) {
  T.ColorManagement.legacyMode = false
  const r = new T.WebGLRenderer({ antialias: true, alpha: true })
  r.outputEncoding = T.sRGBEncoding
  r.shadowMap.enabled = true
  r.shadowMap.type = T.PCFSoftShadowMap
  r.setClearColor(0x000000, 0)
  r.setPixelRatio(1)
  r.setSize(pw, ph, false)
  return r
}
