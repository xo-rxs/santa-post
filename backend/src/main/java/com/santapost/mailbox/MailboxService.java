package com.santapost.mailbox;

import java.security.SecureRandom;
import java.time.Clock;
import java.util.Optional;

import com.santapost.common.ApiException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class MailboxService {

	/** 헷갈리는 글자(0·o, 1·l·i)를 뺀 글자들 */
	private static final String CODE_CHARS = "abcdefghjkmnpqrstuvwxyz23456789";
	private static final int CODE_LENGTH = 8;

	private final UserRepository users;
	private final MailboxRepository mailboxes;
	private final Clock clock;
	private final SecureRandom random = new SecureRandom();

	MailboxService(UserRepository users, MailboxRepository mailboxes, Clock clock) {
		this.users = users;
		this.mailboxes = mailboxes;
		this.clock = clock;
	}

	/**
	 * 카카오 로그인이 끝났을 때. 처음이면 계정과 편지함을 만든다.
	 * 이미 편지함이 있으면 그대로 두고(닉네임도 그대로) 그 계정으로 로그인만 한다.
	 * @param nickname 랜딩에서 입력한 닉네임. 편지함이 이미 있으면 없어도 된다.
	 * @return 계정 id
	 */
	@Transactional
	public Long login(long kakaoId, String nickname) {
		User user = users.findByKakaoId(kakaoId).orElseGet(() -> users.save(new User(kakaoId, clock.instant())));
		if (mailboxes.findByUserId(user.getId()).isEmpty()) {
			if (nickname == null || nickname.isBlank()) {
				throw new ApiException(HttpStatus.BAD_REQUEST, "NICKNAME_REQUIRED", "닉네임을 먼저 정해주세요");
			}
			int arrivalOffset = Mailbox.ARRIVAL_MIN_SECONDS
					+ random.nextInt(Mailbox.ARRIVAL_MAX_SECONDS - Mailbox.ARRIVAL_MIN_SECONDS + 1);
			mailboxes.save(new Mailbox(user.getId(), newCode(), cleanNickname(nickname), arrivalOffset, clock.instant()));
		}
		return user.getId();
	}

	@Transactional(readOnly = true)
	public Optional<Mailbox> findByUser(Long userId) {
		return mailboxes.findByUserId(userId);
	}

	@Transactional(readOnly = true)
	public Mailbox getByCode(String code) {
		return mailboxes.findByCode(code).orElseThrow(() -> ApiException.notFound("편지함을 찾을 수 없어요"));
	}

	@Transactional
	public Mailbox rename(Long userId, String nickname) {
		Mailbox mailbox = mailboxes.findByUserId(userId).orElseThrow(() -> ApiException.notFound("편지함이 아직 없어요"));
		mailbox.rename(cleanNickname(nickname));
		return mailbox;
	}

	/** 위치는 0.1도(약 10km) 단위로 반올림해서만 저장한다. */
	@Transactional
	public Mailbox moveHome(Long userId, Double lat, Double lon) {
		if (lat == null || lon == null || !(lat >= -90 && lat <= 90) || !(lon >= -180 && lon <= 180)) {
			throw ApiException.badRequest("위치가 올바르지 않아요");
		}
		Mailbox mailbox = mailboxes.findByUserId(userId).orElseThrow(() -> ApiException.notFound("편지함이 아직 없어요"));
		mailbox.moveHome(roundToTenth(lat), roundToTenth(lon));
		return mailbox;
	}

	static double roundToTenth(double degrees) {
		return Math.round(degrees * 10) / 10.0;
	}

	public static String cleanNickname(String nickname) {
		String n = nickname == null ? "" : nickname.strip();
		if (n.isEmpty() || n.length() > Mailbox.NICKNAME_MAX) {
			throw ApiException.badRequest("닉네임은 1~" + Mailbox.NICKNAME_MAX + "자로 적어주세요");
		}
		return n;
	}

	private String newCode() {
		while (true) {
			StringBuilder sb = new StringBuilder(CODE_LENGTH);
			for (int i = 0; i < CODE_LENGTH; i++) {
				sb.append(CODE_CHARS.charAt(random.nextInt(CODE_CHARS.length())));
			}
			if (!mailboxes.existsByCode(sb.toString())) {
				return sb.toString();
			}
		}
	}
}
