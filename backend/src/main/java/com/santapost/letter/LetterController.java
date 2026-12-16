package com.santapost.letter;

import java.util.UUID;

import com.santapost.auth.Sessions;
import com.santapost.letter.LetterDtos.Detail;
import com.santapost.letter.LetterDtos.GuessRequest;
import com.santapost.letter.LetterDtos.GuessResult;
import com.santapost.letter.LetterDtos.Inbox;
import com.santapost.letter.LetterDtos.Receipt;
import com.santapost.letter.LetterDtos.SendRequest;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api")
class LetterController {

	private final LetterService letters;

	private final LetterRateLimiter limiter;

	LetterController(LetterService letters, LetterRateLimiter limiter) {
		this.letters = letters;
		this.limiter = limiter;
	}

	/** 편지 보내기 (게스트). 같은 주소에서 너무 자주 보내면 429 TOO_MANY. */
	@PostMapping("/mailboxes/{code}/letters")
	@ResponseStatus(HttpStatus.CREATED)
	Receipt send(@PathVariable String code, @RequestBody SendRequest body, HttpServletRequest request) {
		LetterRateLimiter.Permit permit = limiter.acquire(request.getRemoteAddr(), code);
		try {
			return letters.send(code, body);
		}
		catch (RuntimeException e) {
			// 접수되지 않은 편지는 세지 않는다.
			permit.release();
			throw e;
		}
	}

	/** 접수증 다시 보기 (게스트). 주소의 번호를 아는 사람만 볼 수 있다. */
	@GetMapping("/receipts/{receiptId}")
	Receipt receipt(@PathVariable UUID receiptId) {
		return letters.receipt(receiptId);
	}

	/** 내 편지함 */
	@GetMapping("/inbox")
	Inbox inbox(HttpServletRequest request) {
		return letters.inbox(Sessions.requireUserId(request));
	}

	/** 편지 읽기. 배달 시각 전에는 403. */
	@GetMapping("/letters/{id}")
	Detail read(@PathVariable long id, HttpServletRequest request) {
		return letters.read(Sessions.requireUserId(request), id);
	}

	/** 추리 한 번 */
	@PostMapping("/letters/{id}/guesses")
	GuessResult guess(@PathVariable long id, @RequestBody GuessRequest body, HttpServletRequest request) {
		return letters.guess(Sessions.requireUserId(request), id, body.name());
	}
}
