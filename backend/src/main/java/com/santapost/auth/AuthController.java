package com.santapost.auth;

import java.net.URI;
import java.security.SecureRandom;
import java.util.HexFormat;

import com.santapost.common.ApiException;
import com.santapost.common.SantaPostProperties;
import com.santapost.mailbox.MailboxService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.util.UriComponentsBuilder;

@RestController
@RequestMapping("/api")
class AuthController {

	private static final Logger log = LoggerFactory.getLogger(AuthController.class);
	private static final String STATE = "kakaoState";
	private static final String PENDING_NICKNAME = "pendingNickname";

	/**
	 * @param homeLat 받는 사람 위치(0.1도 단위). 아직 고르지 않았으면 null
	 */
	record MailboxView(String code, String nickname, Double homeLat, Double homeLon) {
	}

	/**
	 * @param devLogin 개발용 로그인을 쓸 수 있는지
	 * @param kakaoLogin 카카오 로그인이 설정돼 있는지
	 * @param kakaoJsKey 카카오톡 공유에 쓰는 JavaScript 키. 설정하지 않았으면 null이고 화면은 공유 버튼을 숨긴다.
	 * @param mailbox 로그인했고 편지함이 있으면
	 */
	record MeResponse(boolean loggedIn, boolean devLogin, boolean kakaoLogin, String kakaoJsKey, MailboxView mailbox) {
	}

	record DevLoginRequest(String nickname, Integer account) {
	}

	private final SantaPostProperties props;
	private final KakaoClient kakao;
	private final MailboxService mailboxes;
	private final SecureRandom random = new SecureRandom();

	AuthController(SantaPostProperties props, KakaoClient kakao, MailboxService mailboxes) {
		this.props = props;
		this.kakao = kakao;
		this.mailboxes = mailboxes;
	}

	@GetMapping("/me")
	MeResponse me(HttpServletRequest request) {
		Long userId = Sessions.userId(request);
		MailboxView mailbox = userId == null ? null
				: mailboxes.findByUser(userId).map(m -> new MailboxView(m.getCode(), m.getNickname(), m.getHomeLat(), m.getHomeLon())).orElse(null);
		return new MeResponse(userId != null, props.devLogin(), props.kakao().configured(), props.kakao().shareKey(),
				mailbox);
	}

	/**
	 * 카카오 로그인 시작. 브라우저를 이 주소로 보낸다(화면 이동).
	 * 닉네임을 주면 편지함을 만드는 로그인이고, 닉네임은 돌아올 때까지 세션에 둔다.
	 * 닉네임 없이 오면 이미 만든 편지함으로 들어가는 로그인이다 ("이미 편지함이 있어요").
	 */
	@GetMapping("/auth/kakao/start")
	ResponseEntity<Void> start(@RequestParam(required = false) String nickname, HttpServletRequest request) {
		if (!props.kakao().configured()) {
			throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "KAKAO_NOT_CONFIGURED", "카카오 로그인이 아직 설정되지 않았어요");
		}
		byte[] bytes = new byte[16];
		random.nextBytes(bytes);
		String state = HexFormat.of().formatHex(bytes);
		HttpSession session = request.getSession(true);
		session.setAttribute(STATE, state);
		if (nickname != null && !nickname.isBlank()) {
			session.setAttribute(PENDING_NICKNAME, MailboxService.cleanNickname(nickname));
		}
		else {
			// 편지함을 만들려다 그만둔 적이 있어도 그때 적은 이름으로 편지함이 생기지 않게 한다.
			session.removeAttribute(PENDING_NICKNAME);
		}
		URI authorize = UriComponentsBuilder.fromUriString(KakaoRestClient.AUTHORIZE_URL)
				.queryParam("response_type", "code").queryParam("client_id", props.kakao().clientId())
				.queryParam("redirect_uri", props.kakao().redirectUri()).queryParam("state", state).build().encode()
				.toUri();
		return redirect(authorize);
	}

	/**
	 * 카카오가 돌려보내는 주소.
	 * 편지함을 만드는 로그인이면 성공했을 때 편지함 생성 완료 화면으로, 실패하면 로그인 화면으로 보낸다.
	 * 이미 만든 편지함으로 들어가는 로그인이면 성공했을 때 내 편지함으로, 그 계정에 편지함이 없거나 실패하면 그 로그인 화면으로 보낸다.
	 */
	@GetMapping("/auth/kakao/callback")
	ResponseEntity<Void> callback(@RequestParam(required = false) String code,
			@RequestParam(required = false) String state, HttpServletRequest request) {
		HttpSession session = request.getSession(false);
		String expected = session == null ? null : (String) session.getAttribute(STATE);
		String nickname = session == null ? null : (String) session.getAttribute(PENDING_NICKNAME);
		if (session != null) {
			session.removeAttribute(STATE);
			session.removeAttribute(PENDING_NICKNAME);
		}
		// 세션에 적어 둔 닉네임이 없으면 이미 만든 편지함으로 들어가려는 로그인이다. (세션이 아예 없으면 어느 쪽인지 알 수 없다.)
		boolean returning = session != null && nickname == null;
		URI failed = URI.create(props.frontend(returning ? "/login/return?error=kakao" : "/login?error=kakao"));
		// code가 없으면 사용자가 동의를 취소했거나 카카오가 오류를 돌려준 것이다.
		if (code == null || expected == null || !expected.equals(state)) {
			return redirect(failed);
		}
		try {
			Sessions.signIn(request, mailboxes.login(kakao.fetchKakaoId(code), nickname));
		}
		catch (ApiException e) {
			// 만드는 로그인: 닉네임이 올바르지 않다. 들어가는 로그인: 이 카카오 계정에 편지함이 없다.
			return redirect(URI.create(props.frontend(returning ? "/login/return?error=no-mailbox" : "/?error=nickname")));
		}
		catch (RuntimeException e) {
			log.warn("카카오 로그인 실패", e);
			return redirect(failed);
		}
		return redirect(URI.create(props.frontend(returning ? "/inbox" : "/created")));
	}

	/**
	 * 개발용 로그인. santapost.dev-login=true 일 때만 있다. account마다 다른 계정이 된다.
	 * 닉네임 없이 부르면 이미 만든 편지함으로 들어가는 로그인이고, 그 계정에 편지함이 없으면 400 NICKNAME_REQUIRED.
	 */
	@PostMapping("/auth/dev-login")
	MeResponse devLogin(@RequestBody DevLoginRequest body, HttpServletRequest request) {
		if (!props.devLogin()) {
			throw ApiException.notFound("없는 주소예요");
		}
		int account = body.account() == null ? 1 : Math.abs(body.account());
		// 카카오 회원번호는 양수라서 음수는 겹치지 않는다.
		Sessions.signIn(request, mailboxes.login(-Math.max(1, account), body.nickname()));
		return me(request);
	}

	@PostMapping("/auth/logout")
	ResponseEntity<Void> logout(HttpServletRequest request) {
		HttpSession session = request.getSession(false);
		if (session != null) {
			session.invalidate();
		}
		return ResponseEntity.noContent().build();
	}

	private static ResponseEntity<Void> redirect(URI to) {
		return ResponseEntity.status(HttpStatus.FOUND).location(to).build();
	}
}
