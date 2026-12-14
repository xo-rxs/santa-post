package com.santapost.letter;

import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

import com.santapost.common.ApiException;
import com.santapost.letter.LetterDtos.Music;
import com.santapost.letter.LetterDtos.Point;
import com.santapost.letter.LetterDtos.SendRequest;
import com.santapost.letter.LetterDtos.Stroke;

/** 편지 한 통의 상한과 형식. 게스트가 보내는 값이라 전부 서버에서 다시 본다. */
final class LetterValidator {

	static final int MAX_STROKES = 500;
	static final int MAX_POINTS = 20_000;
	static final int MAX_SENDER_NAME = 12;
	static final int MAX_HINT = 20;
	static final int MAX_NOTE = 100;
	static final int MAX_MELODY = 16;
	/** 한 획·한 점이 가질 수 있는 가장 늦은 시각 (1시간) */
	static final double MAX_MS = 3_600_000;

	private static final Set<String> SONGS = Set.of("jingle", "silent", "joy", "wish", "custom");
	/** 화면의 펜은 가는 7, 굵은 15. 시안의 예시 편지(11)처럼 다른 굵기도 있어 범위로 받는다. */
	static final double MAX_WIDTH = 40;
	/** 건반 8음 */
	private static final Set<Integer> KEYS = Set.of(72, 74, 76, 77, 79, 81, 83, 84);

	private LetterValidator() {
	}

	/** @return 저장할 보낸 이름 (익명이면 null) */
	static String senderName(SendRequest r) {
		if (r.anonymous()) {
			return null;
		}
		String name = r.senderName() == null ? "" : r.senderName().strip();
		if (name.isEmpty() || name.length() > MAX_SENDER_NAME) {
			throw ApiException.badRequest("보내는 닉네임은 1~" + MAX_SENDER_NAME + "자로 적어주세요");
		}
		return name;
	}

	static List<String> hints(SendRequest r) {
		if (r.hints() == null || r.hints().size() != 3) {
			throw ApiException.badRequest("힌트는 3개여야 해요");
		}
		List<String> hints = r.hints().stream().map(h -> h == null ? "" : h.strip()).toList();
		if (hints.stream().anyMatch(h -> h.length() > MAX_HINT)) {
			throw ApiException.badRequest("힌트는 " + MAX_HINT + "자까지 적을 수 있어요");
		}
		return hints;
	}

	/** @return 저장할 쪽지 (쓰지 않았으면 null). 줄바꿈은 그대로 두고 앞뒤 공백만 뺀다. */
	static String note(SendRequest r) {
		String note = r.note() == null ? "" : r.note().replace("\r\n", "\n").strip();
		// PostgreSQL은 문자열에 NUL을 담지 못한다.
		if (note.length() > MAX_NOTE || note.indexOf('\u0000') >= 0) {
			throw ApiException.badRequest("짧은 글은 " + MAX_NOTE + "자까지 적을 수 있어요");
		}
		return note.isEmpty() ? null : note;
	}

	static Music music(SendRequest r) {
		Music m = r.music();
		if (m == null || m.song() == null || !SONGS.contains(m.song())) {
			throw ApiException.badRequest("음악을 골라주세요");
		}
		List<Integer> melody = m.melody() == null ? List.of() : m.melody();
		if (melody.size() > MAX_MELODY || melody.stream().anyMatch(n -> n == null || !KEYS.contains(n))) {
			throw ApiException.badRequest("멜로디가 올바르지 않아요");
		}
		if (m.song().equals("custom") && melody.isEmpty()) {
			throw ApiException.badRequest("멜로디를 한 음 이상 적어주세요");
		}
		return new Music(m.song(), melody);
	}

	static String melodyText(Music m) {
		return m.melody().stream().map(String::valueOf).collect(Collectors.joining(","));
	}

	static List<Integer> melodyOf(String text) {
		return text.isEmpty() ? List.of() : List.of(text.split(",")).stream().map(Integer::valueOf).toList();
	}

	static List<Stroke> strokes(SendRequest r) {
		List<Stroke> strokes = r.strokes();
		if (strokes == null) {
			throw ApiException.badRequest("편지 내용이 없어요");
		}
		if (strokes.size() > MAX_STROKES) {
			throw tooLarge();
		}
		int points = 0;
		for (Stroke s : strokes) {
			if (s == null || s.w() == null || !(s.w() >= 1 && s.w() <= MAX_WIDTH) || !time(s.start()) || s.pts() == null
					|| s.pts().isEmpty()) {
				throw ApiException.badRequest("편지 내용이 올바르지 않아요");
			}
			points += s.pts().size();
			if (points > MAX_POINTS) {
				throw tooLarge();
			}
			for (Point p : s.pts()) {
				if (p == null || !coord(p.x()) || !coord(p.y()) || !time(p.t())) {
					throw ApiException.badRequest("편지 내용이 올바르지 않아요");
				}
			}
		}
		return strokes;
	}

	private static ApiException tooLarge() {
		return new ApiException(org.springframework.http.HttpStatus.CONTENT_TOO_LARGE, "TOO_LARGE",
				"편지가 너무 길어요. 조금 줄여주세요");
	}

	/** 창문은 342×430. 손가락이 창틀 밖으로 조금 나간 점까지 받는다. */
	private static boolean coord(Double v) {
		return v != null && Double.isFinite(v) && v >= -200 && v <= 800;
	}

	private static boolean time(Double v) {
		return v != null && Double.isFinite(v) && v >= 0 && v <= MAX_MS;
	}
}
