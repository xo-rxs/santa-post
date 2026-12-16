package com.santapost.letter;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "letters")
public class Letter {

	public static final int MAX_TRIES = 3;

	public static final String NONE = "none";
	public static final String GUESSING = "guessing";
	public static final String REVEALED = "revealed";
	public static final String SECRET = "secret";

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@Column(name = "receipt_id", nullable = false, unique = true)
	private UUID receiptId;

	@Column(name = "mailbox_id", nullable = false)
	private Long mailboxId;

	@Column(nullable = false)
	private boolean anonymous;

	@Column(name = "sender_name", length = 12)
	private String senderName;

	@Column(nullable = false, length = 20)
	private String hint1;

	@Column(nullable = false, length = 20)
	private String hint2;

	@Column(nullable = false, length = 20)
	private String hint3;

	@Column(name = "music_song", nullable = false, length = 10)
	private String musicSong;

	@Column(name = "music_melody", nullable = false, length = 80)
	private String musicMelody;

	@Column(nullable = false, columnDefinition = "text")
	private String strokes;

	/** 창문 아래 끼워 둔 짧은 글. 쓰지 않았으면 null. */
	@Column(length = 100)
	private String note;

	@Column(name = "guess_status", nullable = false, length = 10)
	private String guessStatus;

	@Column(name = "guess_tries", nullable = false)
	private int guessTries;

	@Column(name = "created_at", nullable = false)
	private Instant createdAt;

	protected Letter() {
	}

	Letter(Long mailboxId, String senderName, List<String> hints, String musicSong, String musicMelody, String strokes,
			String note, Instant now) {
		this.receiptId = UUID.randomUUID();
		this.mailboxId = mailboxId;
		this.anonymous = senderName == null;
		this.senderName = senderName;
		this.hint1 = hints.get(0);
		this.hint2 = hints.get(1);
		this.hint3 = hints.get(2);
		this.musicSong = musicSong;
		this.musicMelody = musicMelody;
		this.strokes = strokes;
		this.note = note;
		// 익명 편지는 맞힐 이름이 없어서 추리 대상이 아니다.
		this.guessStatus = this.anonymous ? NONE : GUESSING;
		this.createdAt = now;
	}

	/** 추리 한 번. 공백을 빼고 대소문자를 무시했을 때 보낸 이름과 완전히 같아야 정답이다. */
	void guess(String name) {
		if (!GUESSING.equals(guessStatus)) {
			throw new IllegalStateException("추리할 수 없는 편지");
		}
		guessTries++;
		if (normalize(name).equals(normalize(senderName))) {
			guessStatus = REVEALED;
		}
		else if (guessTries >= MAX_TRIES) {
			guessStatus = SECRET;
		}
	}

	static String normalize(String s) {
		return s.replaceAll("\\s+", "").toLowerCase(java.util.Locale.ROOT);
	}

	public Long getId() {
		return id;
	}

	UUID getReceiptId() {
		return receiptId;
	}

	Long getMailboxId() {
		return mailboxId;
	}

	boolean isAnonymous() {
		return anonymous;
	}

	String getSenderName() {
		return senderName;
	}

	List<String> getHints() {
		return List.of(hint1, hint2, hint3);
	}

	String getMusicSong() {
		return musicSong;
	}

	String getMusicMelody() {
		return musicMelody;
	}

	String getStrokes() {
		return strokes;
	}

	String getNote() {
		return note;
	}

	String getGuessStatus() {
		return guessStatus;
	}

	int getGuessTries() {
		return guessTries;
	}

	int getLives() {
		return lives(guessStatus, guessTries);
	}

	/** 남은 추리 횟수 */
	static int lives(String guessStatus, int guessTries) {
		return GUESSING.equals(guessStatus) ? MAX_TRIES - guessTries : 0;
	}

	/** 화면에 내보낼 보낸 이름. 정답은 맞힌 뒤에만 서버 밖으로 나간다. */
	static String revealedName(String guessStatus, String senderName) {
		return REVEALED.equals(guessStatus) ? senderName : null;
	}

	Instant getCreatedAt() {
		return createdAt;
	}
}
