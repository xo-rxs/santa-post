package com.santapost.letter;

import java.time.Instant;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

import tools.jackson.databind.JsonNode;

/** 편지 API가 주고받는 모양. 프론트엔드의 Letter(Stroke[])·MusicChoice와 같은 이름을 쓴다. */
final class LetterDtos {

	private LetterDtos() {
	}

	record Point(Double x, Double y, Double t) {
	}

	record Stroke(Double w, Double start, List<Point> pts) {
	}

	record Music(String song, List<Integer> melody) {
	}

	/**
	 * @param senderName 닉네임으로 보낼 때만. 추리 정답이 된다.
	 * @param hints 정확히 3개 (빈 문자열 가능)
	 * @param strokes 창문에 쓴 획. 쪽지가 있으면 비어도 된다.
	 * @param note 창문 아래 끼워 두는 짧은 글 (100자까지). 그림이 있으면 없어도 된다.
	 */
	record SendRequest(boolean anonymous, String senderName, List<String> hints, Music music, List<Stroke> strokes,
			String note) {
	}

	/**
	 * 보낸 사람이 보는 접수증
	 * @param to 받는 사람 닉네임
	 * @param toCode 받는 편지함 코드 (한 통 더 쓸 때)
	 */
	record Receipt(UUID receiptId, String number, String to, String toCode, boolean anonymous, String senderName, Music music,
			int hintCount, Instant sentAt, OffsetDateTime deliveryAt, JsonNode strokes) {
	}

	/**
	 * 편지함 목록의 한 줄. 내용(획·힌트)은 들어 있지 않다.
	 * @param guessStatus none | guessing | revealed | secret
	 * @param senderName 정체가 공개됐을 때만
	 */
	record Summary(long id, String guessStatus, int lives, int tries, String senderName, String song) {
	}

	/**
	 * @param deliveryAt 썰매가 출발하는 시각 (12월 25일 0시)
	 * @param arrivalAt 이 편지함에 썰매가 도착하는 시각 (출발 뒤 2~5분)
	 * @param now 서버의 지금 시각. 화면이 기기 시계 대신 이걸로 남은 시간을 센다.
	 * @param delivered 썰매가 도착했는지. 도착 전에는 letters가 비어 있고 count만 온다.
	 */
	record Inbox(String code, String nickname, OffsetDateTime deliveryAt, OffsetDateTime arrivalAt, Instant now,
			boolean delivered, long count, List<Summary> letters) {
	}

	/** @param note 창문 아래 끼워 둔 짧은 글. 없으면 null */
	record Detail(long id, String guessStatus, int lives, int tries, String senderName, List<String> hints,
			Music music, JsonNode strokes, String note) {
	}

	record GuessRequest(String name) {
	}

	record GuessResult(String guessStatus, int lives, int tries, String senderName) {
	}
}
