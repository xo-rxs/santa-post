// 개인정보 처리방침. 주소는 /privacy.
//
// ⚠ 초안이다. 내용은 태균이 확인해야 하고, 법적으로 충분한지는 확인하지 않았다 (docs/03-open-questions.md 22번).
// ⚠ 시안에 없는 화면이라 기존 스타일만으로 만들었다.
// 문의처(lib/privacy.ts)가 비어 있는 동안에는 랜딩·로그인 화면에 링크하지 않는다.
//
// 여기 적은 내용은 실제 동작과 맞아야 한다. 받는 정보·보관 기간·외부 서비스가 바뀌면 같이 고친다.
// - 받는 정보: backend의 V1~V6 마이그레이션 (users, mailboxes, letters, spring_session)
// - 접속 주소: LetterRateLimiter (메모리에서 10분), Caddy는 접속 기록을 남기지 않는다 (deploy/Caddyfile)
// - 보관: 서비스 종료 2027-01-31, 세션 30일, DB 백업 7일치 (deploy/backup/backup.sh)
// - 방문 통계: Google Analytics (lib/analytics.ts — 보내는 것, 쿠키 60일). 배포에 측정 ID를 넣었을 때만 켜진다
// - 서버 상태 기록: Datadog (deploy/compose.yaml의 datadog·backend — 보내는 것, 주소에서 지우는 것). 배포에 키를 넣었을 때만 켜진다

import type { ReactNode } from 'react'
import { PRIVACY_CONTACT } from '../lib/privacy'
import Screen from './Screen'
import { TopBar } from './ui'

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="col" style={{ gap: 10 }}>
      <h2 style={{ fontSize: 19, lineHeight: 1.4 }}>{title}</h2>
      {children}
    </section>
  )
}

export default function Privacy() {
  return (
    <Screen snow={30}>
      <TopBar title="개인정보 처리방침" heading fade back={{ to: '/', label: '처음으로' }} />

      <div className="rel col privacy" style={{ padding: '8px 24px 40px', gap: 28 }}>
        <p>산타 우편은 편지를 주고받는 데 꼭 필요한 정보만 받아요. 어떤 정보를 왜 받고 언제 지우는지 알려드려요.</p>

        <Section title="1. 받는 정보">
          <h3>편지함을 만드는 분 (카카오 로그인)</h3>
          <ul>
            <li>카카오 회원번호: 카카오가 이 서비스에만 알려주는 숫자예요. 카카오에 등록된 이름, 이메일, 프로필 사진, 친구 목록은 받지 않아요.</li>
            <li>편지함 이름: 편지함을 만들 때 직접 적은 이름이에요.</li>
            <li>썰매가 올 위치: 고른 도시나 기기의 위치를 위도·경도 0.1도(약 10km) 단위로 반올림한 값이에요. 정확한 위치는 저장하지 않아요.</li>
          </ul>
          <h3>편지를 쓰는 분 (로그인 없음)</h3>
          <ul>
            <li>창문에 쓴 그림, 짧은 글, 보내는 이름(적은 경우), 정체 힌트, 고른 음악</li>
            <li>편지를 쓴 사람이 누구인지 알 수 있는 계정 정보는 받지 않아요.</li>
          </ul>
          <h3>쓰는 동안 자동으로 생기는 정보</h3>
          <ul>
            <li>로그인 쿠키: 로그인을 유지하는 데 써요. 마지막 접속 뒤 30일 동안 남아요.</li>
            <li>접속 주소(IP): 편지 도배를 막으려고, 편지를 보낸 주소를 최대 10분 동안 서버 메모리에서만 세요. 저장하지 않아요.</li>
            <li>브라우저에만 두는 값: 편지함을 만들 때 적은 이름과 로그인을 시작했다는 표시(탭을 닫으면 사라져요), 굴뚝 도착 화면을 봤는지 여부예요. 서버에 따로 저장하지 않아요.</li>
            <li>
              방문 통계(Google Analytics): 어떤 화면을 봤는지, 편지함 만들기·편지 보내기·공유·추리를 했는지, 기기와 브라우저 종류를 구글에 보내요. 방문자를 구분하는 쿠키(_ga)를 60일 동안
              둬요. 편지함 주소, 이름, 편지 내용, 위치는 보내지 않아요. 브라우저가 구글 서버에 접속하므로 접속 주소(IP)는 구글에 전달돼요.
            </li>
            <li>
              서버 상태 기록(Datadog): 서버가 요청을 언제 받았고 얼마나 걸렸는지, 오류가 났는지, 브라우저 종류를 보내요. 편지함 주소, 이름, 편지 내용, 위치, 접속 주소(IP)는 보내지 않아요.
            </li>
          </ul>
        </Section>

        <Section title="2. 쓰는 곳">
          <ul>
            <li>카카오 회원번호: 내 편지함을 다시 열 수 있게 본인을 구분해요.</li>
            <li>편지함 이름: 편지를 쓰는 사람에게 누구의 편지함인지 보여줘요.</li>
            <li>위치: 썰매 경로를 그리는 데만 써요. 다른 사람에게 보여주지 않아요.</li>
            <li>편지: 12월 25일 0시에 썰매가 도착한 뒤 편지함 주인에게만 보여줘요. 보낸 이름은 주인이 맞혔을 때만 공개돼요.</li>
          </ul>
          <ul>
            <li>방문 통계와 서버 상태 기록: 어느 화면에서 막히는지, 서버가 잘 버티는지 보는 데만 써요.</li>
          </ul>
          <p>광고나 마케팅에는 쓰지 않아요.</p>
        </Section>

        <Section title="3. 보관 기간과 삭제">
          <ul>
            <li>서비스는 2027년 1월 31일까지 운영해요. 종료한 뒤 편지, 계정(카카오 회원번호와 편지함 이름), 위치를 모두 지워요.</li>
            <li>로그인 정보는 마지막 접속 뒤 30일이 지나면 지워져요.</li>
            <li>사고에 대비한 백업은 최근 것만 보관하고, 서비스를 종료할 때 함께 지워요.</li>
            <li>방문 통계와 서버 상태 기록은 Google Analytics와 Datadog에서 각각 정해진 보관 기간이 지나면 지워져요.</li>
          </ul>
          <p>그 전에 지우고 싶으면 아래 문의처로 알려주세요.</p>
        </Section>

        <Section title="4. 다른 곳에 주는 정보">
          <p>받은 정보를 다른 사람이나 회사에 주거나 팔지 않아요. 다만 서비스를 운영하려고 아래 외부 서비스를 써요.</p>
          <ul>
            <li>Google Cloud (서울 리전): 서버와 데이터베이스가 있는 곳이에요.</li>
            <li>카카오: 카카오 로그인과 카카오톡 공유에 써요. 로그인하거나 공유 버튼이 있는 화면을 열면 브라우저가 카카오 서버에 접속해요.</li>
            <li>Google Analytics (구글, 해외 서버): 방문 통계를 내는 데 써요. 화면을 열면 브라우저가 구글 서버에 접속해요.</li>
            <li>Datadog (해외 서버): 서버가 잘 돌고 있는지 지켜보는 데 써요.</li>
          </ul>
          <p>방문 통계를 원하지 않으면 브라우저의 쿠키 차단이나 추적 방지 기능으로 막을 수 있어요. 막아도 서비스는 그대로 쓸 수 있어요.</p>
        </Section>

        <Section title="5. 내 정보 지우기">
          <p>내 편지함, 위치, 받은 편지를 지워 달라고 요청할 수 있어요. 편지를 쓴 분은 로그인 없이 보내기 때문에, 접수증 주소를 함께 알려주시면 그 편지를 찾을 수 있어요.</p>
        </Section>

        <Section title="6. 안전하게 지키는 방법">
          <ul>
            <li>모든 통신은 HTTPS로 암호화해요.</li>
            <li>데이터베이스는 서버 밖에서 접속할 수 없어요.</li>
            <li>편지는 썰매가 도착한 뒤 편지함 주인만 열 수 있어요.</li>
          </ul>
        </Section>

        <Section title="7. 문의처">
          {PRIVACY_CONTACT ? (
            <p>
              산타 우편 운영자 · <a href={`mailto:${PRIVACY_CONTACT}`}>{PRIVACY_CONTACT}</a>
            </p>
          ) : (
            <p>문의처는 준비 중이에요.</p>
          )}
        </Section>

        <p className="small">이 방침은 2026년 12월 18일부터 적용돼요.</p>
      </div>
    </Screen>
  )
}
