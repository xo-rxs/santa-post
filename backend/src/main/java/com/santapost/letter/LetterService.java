package com.santapost.letter;

import java.time.Clock;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

import com.santapost.common.ApiException;
import com.santapost.common.SantaPostProperties;
import com.santapost.letter.LetterDtos.Detail;
import com.santapost.letter.LetterDtos.GuessResult;
import com.santapost.letter.LetterDtos.Inbox;
import com.santapost.letter.LetterDtos.Music;
import com.santapost.letter.LetterDtos.Receipt;
import com.santapost.letter.LetterDtos.SendRequest;
import com.santapost.letter.LetterDtos.Stroke;
import com.santapost.letter.LetterDtos.Summary;
import com.santapost.mailbox.Mailbox;
import com.santapost.mailbox.MailboxRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.ObjectMapper;

@Service
class LetterService {

	private final LetterRepository letters;
	private final MailboxRepository mailboxes;
	private final SantaPostProperties props;
	private final Clock clock;
	private final ObjectMapper json;

	LetterService(LetterRepository letters, MailboxRepository mailboxes, SantaPostProperties props, Clock clock,
			ObjectMapper json) {
		this.letters = letters;
		this.mailboxes = mailboxes;
		this.props = props;
		this.clock = clock;
		this.json = json;
	}

	/** 썰매가 출발했는지. 출발한 뒤에는 편지를 받지 않는다. */
	private boolean departed() {
		return !clock.instant().isBefore(props.deliveryInstant());
	}

	/** 썰매가 이 편지함에 도착했는지. 도착한 뒤에만 편지를 읽을 수 있다. */
	private boolean arrived(Mailbox mailbox) {
		return !clock.instant().isBefore(mailbox.arrivalAt(props.deliveryInstant()));
	}

	/** 편지 보내기. 로그인 없이 부른다. 배달 시각이 지나면 받지 않는다. 창문 그림과 쪽지 중 하나는 있어야 한다. */
	@Transactional
	Receipt send(String code, SendRequest request) {
		Mailbox mailbox = mailboxes.findByCode(code).orElseThrow(() -> ApiException.notFound("편지함을 찾을 수 없어요"));
		if (departed()) {
			throw new ApiException(HttpStatus.FORBIDDEN, "CLOSED", "12월 25일 0시에 접수가 마감됐어요");
		}
		Music music = LetterValidator.music(request);
		List<Stroke> strokes = LetterValidator.strokes(request);
		String note = LetterValidator.note(request);
		if (strokes.isEmpty() && note == null) {
			throw ApiException.badRequest("그림이나 글 중 하나는 있어야 보낼 수 있어요");
		}
		Letter letter = letters.save(new Letter(mailbox.getId(), LetterValidator.senderName(request),
				LetterValidator.hints(request), music.song(), LetterValidator.melodyText(music),
				json.writeValueAsString(strokes), note, clock.instant()));
		return receipt(letter, mailbox);
	}

	@Transactional(readOnly = true)
	Receipt receipt(UUID receiptId) {
		Letter letter = letters.findByReceiptId(receiptId).orElseThrow(() -> ApiException.notFound("접수증을 찾을 수 없어요"));
		return receipt(letter, mailboxes.findById(letter.getMailboxId()).orElseThrow());
	}

	private Receipt receipt(Letter l, Mailbox mailbox) {
		int hintCount = (int) l.getHints().stream().filter(h -> !h.isEmpty()).count();
		return new Receipt(l.getReceiptId(), "1225-%04d".formatted(l.getId() % 10_000), mailbox.getNickname(),
				mailbox.getCode(), l.isAnonymous(), l.getSenderName(), music(l), hintCount, l.getCreatedAt(), props.deliveryAt(),
				json.readTree(l.getStrokes()));
	}

	/** 내 편지함. 썰매가 도착하기 전에는 몇 통인지만 알려준다. */
	@Transactional(readOnly = true)
	Inbox inbox(Long userId) {
		Mailbox mailbox = myMailbox(userId);
		boolean delivered = arrived(mailbox);
		List<Summary> list = delivered ? letters.findSummariesByMailboxIdOrderById(mailbox.getId()).stream()
				.map(l -> new Summary(l.id(), l.guessStatus(), Letter.lives(l.guessStatus(), l.guessTries()), l.guessTries(),
						Letter.revealedName(l.guessStatus(), l.senderName()), l.musicSong()))
				.toList() : List.of();
		long count = delivered ? list.size() : letters.countByMailboxId(mailbox.getId());
		OffsetDateTime arrivalAt = mailbox.arrivalAt(props.deliveryInstant()).atOffset(props.deliveryAt().getOffset());
		return new Inbox(mailbox.getCode(), mailbox.getNickname(), props.deliveryAt(), arrivalAt, clock.instant(), delivered,
				count, list);
	}

	@Transactional(readOnly = true)
	Detail read(Long userId, long letterId) {
		Letter l = mine(userId, letters.findById(letterId).orElse(null));
		return new Detail(l.getId(), l.getGuessStatus(), l.getLives(), l.getGuessTries(), revealedName(l),
				l.getHints(), music(l), json.readTree(l.getStrokes()), l.getNote());
	}

	@Transactional
	GuessResult guess(Long userId, long letterId, String name) {
		Letter l = mine(userId, letters.findForUpdate(letterId).orElse(null));
		if (!Letter.GUESSING.equals(l.getGuessStatus())) {
			throw new ApiException(HttpStatus.CONFLICT, "NOT_GUESSABLE", "더 추리할 수 없는 편지예요");
		}
		if (name == null || name.isBlank()) {
			throw ApiException.badRequest("이름을 먼저 적어주세요");
		}
		l.guess(name);
		return new GuessResult(l.getGuessStatus(), l.getLives(), l.getGuessTries(), revealedName(l));
	}

	private Mailbox myMailbox(Long userId) {
		return mailboxes.findByUserId(userId)
				.orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "NO_MAILBOX", "편지함이 아직 없어요"));
	}

	/** 내 편지함의 편지이고 썰매가 도착했을 때만 돌려준다. 남의 편지는 없는 것처럼 답한다. */
	private Letter mine(Long userId, Letter letter) {
		Mailbox mailbox = myMailbox(userId);
		if (letter == null || !letter.getMailboxId().equals(mailbox.getId())) {
			throw ApiException.notFound("편지를 찾을 수 없어요");
		}
		if (!arrived(mailbox)) {
			throw new ApiException(HttpStatus.FORBIDDEN, "NOT_DELIVERED", "편지는 썰매가 도착하면 열 수 있어요");
		}
		return letter;
	}

	/** 정답은 맞힌 뒤에만 서버 밖으로 나간다. */
	private static String revealedName(Letter l) {
		return Letter.revealedName(l.getGuessStatus(), l.getSenderName());
	}

	private static Music music(Letter l) {
		return new Music(l.getMusicSong(), LetterValidator.melodyOf(l.getMusicMelody()));
	}
}
