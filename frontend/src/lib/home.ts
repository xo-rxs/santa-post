// 받는 사람 위치(우리 집)와 썰매가 나는 거리.
// 위치는 서버가 0.1도(약 10km) 단위로 반올림해 편지함에 저장한다. 화면에서도 보내기 전에 반올림한다.

export type Home = { lat: number; lon: number }

/** 위치를 아직 고르지 않았을 때 지구본이 쓰는 시안 값 */
export const DEFAULT_HOME: Home = { lat: 38.6, lon: 127 }

/** 썰매가 출발하는 위도. 지구본 장면(globe.ts)의 경로 시작점과 같다. */
const START_LAT = 79
const KM_PER_DEGREE = 111.19

export const roundHome = (lat: number, lon: number): Home => ({
  lat: Math.round(lat * 10) / 10,
  lon: Math.round(lon * 10) / 10,
})

/** 북위 79도에서 같은 경도를 따라 집까지 내려오는 거리(km). 지구본의 경로는 보기 좋게 휘어 있어 이보다 길게 그려진다. */
export const flightKm = (home: Home): number => Math.round(Math.abs(START_LAT - home.lat) * KM_PER_DEGREE)

/** 시안의 도시 칩 8개. 좌표는 시청 근처를 0.1도로 반올림한 값. */
export const CITIES: { name: string; home: Home }[] = [
  { name: '서울', home: { lat: 37.6, lon: 127.0 } },
  { name: '대전', home: { lat: 36.4, lon: 127.4 } },
  { name: '부산', home: { lat: 35.2, lon: 129.1 } },
  { name: '인천', home: { lat: 37.5, lon: 126.7 } },
  { name: '대구', home: { lat: 35.9, lon: 128.6 } },
  { name: '광주', home: { lat: 35.2, lon: 126.9 } },
  { name: '울산', home: { lat: 35.5, lon: 129.3 } },
  { name: '제주', home: { lat: 33.5, lon: 126.5 } },
]
