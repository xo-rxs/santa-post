// 화면들이 같이 쓰는 작은 부품. 아이콘은 전부 24×24 스트로크 SVG다 (이모지 금지).

import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ICON } from './icons'

type IconProps = {
  size?: number
  /** 선 굵기 */
  sw?: number
  color?: string
  /** path의 d. 여러 개면 배열로 */
  d?: string | string[]
  children?: ReactNode
}

export function Icon({ size = 22, sw = 2, color = 'currentColor', d, children }: IconProps) {
  const paths = d === undefined ? [] : Array.isArray(d) ? d : [d]
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" style={{ flex: 'none' }}>
      {paths.map((p) => (
        <path key={p} d={p} />
      ))}
      {children}
    </svg>
  )
}

type TopBarProps = {
  title: string
  /** 제목 크기. 화면 제목(h1)으로 쓸 때 19~20 */
  size?: number
  /** 제목을 h1으로 */
  heading?: boolean
  /** 바탕을 깔아 뒤의 눈이 제목에 겹치지 않게 한다 (아래로 갈수록 투명) */
  fade?: boolean
  back?: { to: string; label: string }
  right?: ReactNode
}

export function TopBar({ title, size = 17, heading = false, fade = false, back, right }: TopBarProps) {
  const Tag = heading ? 'h1' : 'span'
  return (
    <div className="topbar" style={fade ? { background: 'linear-gradient(180deg, #081226 72%, rgba(8,18,38,0))' } : undefined}>
      {back && (
        <Link to={back.to} aria-label={back.label} className="icon-btn" style={{ left: 8 }}>
          <Icon size={24} d={ICON.back} />
        </Link>
      )}
      <Tag className="topbar-title" style={{ fontSize: size }}>
        {title}
      </Tag>
      {right}
    </div>
  )
}

/** 편지 봉투 */
export function Envelope({ width = 34 }: { width?: number }) {
  return (
    <svg aria-hidden="true" width={width} height={(width * 26) / 34} viewBox="0 0 34 26" style={{ display: 'block', flex: 'none' }}>
      <rect x="1" y="1" width="32" height="24" rx="4" fill="#F6F2EA" />
      <path d="M2 4 L17 15 L32 4" fill="none" stroke="#C9BCA4" strokeWidth="1.6" strokeLinejoin="round" />
      <circle cx="17" cy="15.5" r="4" fill="#E5484D" />
    </svg>
  )
}

/** 남은 기회 하트 */
export function Hearts({ lives, total = 3 }: { lives: number; total?: number }) {
  return (
    <>
      {Array.from({ length: total }, (_, i) => {
        const on = i < lives
        return (
          <svg key={i} aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill={on ? '#E5484D' : 'none'} stroke={on ? '#E5484D' : 'rgba(246,242,234,0.5)'} strokeWidth="2" strokeLinejoin="round">
            <path d={ICON.heart} />
          </svg>
        )
      })}
    </>
  )
}
