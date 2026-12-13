package com.santapost.mailbox;

import java.time.Clock;
import java.time.OffsetDateTime;

import com.santapost.auth.Sessions;
import com.santapost.common.SantaPostProperties;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/mailboxes")
class MailboxController {

	/**
	 * @param accepting 지금 편지를 받는지 (배달 시각 전까지)
	 */
	record MailboxInfo(String code, String nickname, OffsetDateTime deliveryAt, boolean accepting) {
	}

	record RenameRequest(String nickname) {
	}

	private final MailboxService mailboxes;
	private final SantaPostProperties props;
	private final Clock clock;

	MailboxController(MailboxService mailboxes, SantaPostProperties props, Clock clock) {
		this.mailboxes = mailboxes;
		this.props = props;
		this.clock = clock;
	}

	/** 편지 쓰기 화면이 받는 사람 이름을 보여줄 때. 로그인 없이 부른다. */
	@GetMapping("/{code}")
	MailboxInfo get(@PathVariable String code) {
		return info(mailboxes.getByCode(code));
	}

	@PatchMapping("/me")
	MailboxInfo rename(@RequestBody RenameRequest body, HttpServletRequest request) {
		return info(mailboxes.rename(Sessions.requireUserId(request), body.nickname()));
	}

	private MailboxInfo info(Mailbox m) {
		return new MailboxInfo(m.getCode(), m.getNickname(), props.deliveryAt(),
				clock.instant().isBefore(props.deliveryInstant()));
	}
}
