package com.santapost;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.BDDMockito.given;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.util.concurrent.atomic.AtomicInteger;

import com.jayway.jsonpath.JsonPath;
import com.santapost.auth.KakaoClient;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.context.annotation.Primary;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.web.util.UriComponentsBuilder;

/** 편지함 만들기 → 편지 보내기 → 배달 전 차단 → 배달 뒤 읽기·추리까지 API 흐름. */
@Import({ TestcontainersConfiguration.class, ApiFlowTests.MovableClockConfig.class })
@SpringBootTest(properties = { "santapost.dev-login=true", "santapost.delivery-at=2026-12-25T00:00:00+09:00",
		"santapost.kakao.client-id=test-key", "santapost.kakao.js-key=test-js-key",
		"santapost.kakao.redirect-uri=http://localhost:5173/api/auth/kakao/callback" })
@AutoConfigureMockMvc
class ApiFlowTests {

	static final Instant BEFORE = Instant.parse("2026-12-13T03:00:00Z");
	/** 12월 25일 0시 정각 (KST). 썰매가 출발한다. */
	static final Instant DEPARTURE = Instant.parse("2026-12-24T15:00:00Z");
	/** 12월 25일 0시 6분 (KST). 어느 편지함이든 썰매가 도착한 뒤다. */
	static final Instant AFTER = Instant.parse("2026-12-24T15:06:00Z");

	static class MovableClock extends Clock {

		volatile Instant now = BEFORE;

		@Override
		public ZoneId getZone() {
			return ZoneOffset.UTC;
		}

		@Override
		public Clock withZone(ZoneId zone) {
			return this;
		}

		@Override
		public Instant instant() {
			return now;
		}
	}

	@TestConfiguration(proxyBeanMethods = false)
	static class MovableClockConfig {

		@Bean
		@Primary
		MovableClock movableClock() {
			return new MovableClock();
		}
	}

	static final AtomicInteger ACCOUNTS = new AtomicInteger(100);

	@Autowired
	MockMvc mvc;

	@Autowired
	MovableClock clock;

	@Autowired
	JdbcTemplate jdbc;

	@MockitoBean
	KakaoClient kakao;

	@BeforeEach
	void reset() {
		clock.now = BEFORE;
	}

	/** @param cookie 로그인 세션 쿠키 */
	record Owner(Cookie cookie, String code) {
	}

	/** 응답이 세션 쿠키를 새로 줬으면 그것을, 아니면 쓰던 것을 돌려준다 (브라우저가 하는 일). */
	static Cookie sessionCookie(MvcResult r, Cookie before) {
		Cookie set = r.getResponse().getCookie("SESSION");
		return set != null ? set : before;
	}

	Owner devLogin(String nickname) throws Exception {
		return devLogin(nickname, ACCOUNTS.incrementAndGet());
	}

	Owner devLogin(String nickname, int account) throws Exception {
		MvcResult r = mvc
			.perform(post("/api/auth/dev-login").contentType(MediaType.APPLICATION_JSON)
				.content("{\"nickname\":\"%s\",\"account\":%d}".formatted(nickname, account)))
			.andExpect(status().isOk())
			.andExpect(jsonPath("$.loggedIn").value(true))
			.andExpect(jsonPath("$.mailbox.nickname").value(nickname))
			.andReturn();
		Cookie cookie = sessionCookie(r, null);
		assertThat(cookie).isNotNull();
		return new Owner(cookie, JsonPath.read(r.getResponse().getContentAsString(), "$.mailbox.code"));
	}

	static String letter(boolean anonymous, String senderName) {
		return """
				{"anonymous": %s, "senderName": %s,
				 "hints": ["같은 반", "안경 씀", ""],
				 "music": {"song": "custom", "melody": [72, 76, 79]},
				 "strokes": [{"w": 7, "start": 0, "pts": [{"x": 10, "y": 20.5, "t": 0}, {"x": 30, "y": 40, "t": 16}]},
				             {"w": 15, "start": 900, "pts": [{"x": 100, "y": 200, "t": 0}]}]}
				""".formatted(anonymous, senderName == null ? "null" : "\"" + senderName + "\"");
	}

	long send(String code, String body) throws Exception {
		clock.now = BEFORE;
		mvc.perform(post("/api/mailboxes/{code}/letters", code).contentType(MediaType.APPLICATION_JSON).content(body))
			.andExpect(status().isCreated());
		return 0;
	}

	/** 배달 뒤 편지함에서 n번째 편지의 id */
	long letterId(Owner owner, int index) throws Exception {
		clock.now = AFTER;
		MvcResult r = mvc.perform(get("/api/inbox").cookie(owner.cookie())).andExpect(status().isOk()).andReturn();
		Number id = JsonPath.read(r.getResponse().getContentAsString(), "$.letters[" + index + "].id");
		return id.longValue();
	}

	@Test
	void kakaoLoginCreatesMailboxWithRandomCode() throws Exception {
		given(kakao.fetchKakaoId("auth-code")).willReturn(987654321L);

		MvcResult start = mvc.perform(get("/api/auth/kakao/start").param("nickname", "겨울감자"))
			.andExpect(status().isFound())
			.andReturn();
		Cookie cookie = sessionCookie(start, null);
		var authorize = UriComponentsBuilder.fromUriString(start.getResponse().getHeader("Location")).build();
		assertThat(authorize.getHost()).isEqualTo("kauth.kakao.com");
		assertThat(authorize.getQueryParams().getFirst("client_id")).isEqualTo("test-key");
		String state = authorize.getQueryParams().getFirst("state");

		// state가 다르면 로그인되지 않는다.
		MvcResult wrong = mvc
			.perform(get("/api/auth/kakao/callback").param("code", "auth-code").param("state", "wrong").cookie(cookie))
			.andExpect(header().string("Location", "/login?error=kakao"))
			.andReturn();
		cookie = sessionCookie(wrong, cookie);

		MvcResult again = mvc.perform(get("/api/auth/kakao/start").param("nickname", "겨울감자").cookie(cookie))
			.andReturn();
		cookie = sessionCookie(again, cookie);
		state = UriComponentsBuilder.fromUriString(again.getResponse().getHeader("Location"))
			.build()
			.getQueryParams()
			.getFirst("state");
		MvcResult done = mvc
			.perform(get("/api/auth/kakao/callback").param("code", "auth-code").param("state", state).cookie(cookie))
			.andExpect(status().isFound())
			.andExpect(header().string("Location", "/created"))
			.andReturn();
		// 로그인하면 세션 id가 바뀌어 쿠키를 새로 받는다.
		Cookie loggedIn = sessionCookie(done, null);
		assertThat(loggedIn).isNotNull();
		assertThat(loggedIn.getValue()).isNotEqualTo(cookie.getValue());

		mvc.perform(get("/api/me").cookie(loggedIn))
			.andExpect(jsonPath("$.loggedIn").value(true))
			.andExpect(jsonPath("$.mailbox.nickname").value("겨울감자"))
			.andExpect(jsonPath("$.mailbox.code").value(org.hamcrest.Matchers.matchesPattern("[a-z2-9]{8}")));
	}

	@Test
	void loginIsKeptInDatabaseAndEndsOnLogout() throws Exception {
		MvcResult r = mvc
			.perform(post("/api/auth/dev-login").contentType(MediaType.APPLICATION_JSON)
				.content("{\"nickname\":\"눈오리\",\"account\":%d}".formatted(ACCOUNTS.incrementAndGet())))
			.andReturn();
		Cookie cookie = r.getResponse().getCookie("SESSION");
		// 쿠키의 만료(Max-Age 30일)·HttpOnly·SameSite는 MockMvc 응답에 나타나지 않아 여기서 확인하지 못한다. 실제 서버로 확인한다.

		// 세션은 서버 메모리가 아니라 DB에 있다.
		assertThat(jdbc.queryForObject("select count(*) from spring_session_attributes where attribute_name = 'userId'",
				Integer.class))
			.isPositive();
		assertThat(jdbc.queryForObject("select max(max_inactive_interval) from spring_session", Integer.class))
			.isEqualTo(30 * 24 * 3600);
		mvc.perform(get("/api/me").cookie(cookie)).andExpect(jsonPath("$.loggedIn").value(true));

		mvc.perform(post("/api/auth/logout").cookie(cookie)).andExpect(status().is2xxSuccessful());
		mvc.perform(get("/api/me").cookie(cookie)).andExpect(jsonPath("$.loggedIn").value(false));
	}

	@Test
	void anonymousVisitorIsNotLoggedIn() throws Exception {
		mvc.perform(get("/api/me"))
			.andExpect(jsonPath("$.loggedIn").value(false))
			// 카카오톡 공유에 쓰는 JavaScript 키는 로그인하지 않아도 내려 준다 (숨기는 값이 아니다).
			.andExpect(jsonPath("$.kakaoJsKey").value("test-js-key"));
		mvc.perform(get("/api/inbox")).andExpect(status().isUnauthorized());
	}

	@Test
	void ownerSetsLocationRoundedAndOthersCannotSeeIt() throws Exception {
		Owner owner = devLogin("눈오리");
		mvc.perform(get("/api/me").cookie(owner.cookie())).andExpect(jsonPath("$.mailbox.homeLat").doesNotExist());

		mvc.perform(put("/api/mailboxes/me/location").cookie(owner.cookie())
				.contentType(MediaType.APPLICATION_JSON)
				.content("{\"lat\": 37.5665, \"lon\": 126.978}"))
			.andExpect(status().isOk())
			.andExpect(jsonPath("$.lat").value(37.6))
			.andExpect(jsonPath("$.lon").value(127.0));
		mvc.perform(get("/api/me").cookie(owner.cookie()))
			.andExpect(jsonPath("$.mailbox.homeLat").value(37.6))
			.andExpect(jsonPath("$.mailbox.homeLon").value(127.0));
		mvc.perform(get("/api/mailboxes/{code}", owner.code()))
			.andExpect(jsonPath("$.homeLat").doesNotExist())
			.andExpect(jsonPath("$.lat").doesNotExist());

		mvc.perform(put("/api/mailboxes/me/location").cookie(owner.cookie())
				.contentType(MediaType.APPLICATION_JSON)
				.content("{\"lat\": 91, \"lon\": 0}"))
			.andExpect(status().isBadRequest());
		mvc.perform(put("/api/mailboxes/me/location").contentType(MediaType.APPLICATION_JSON)
				.content("{\"lat\": 37.5, \"lon\": 127}"))
			.andExpect(status().isUnauthorized());
	}

	@Test
	void guestSendsLetterAndSeesReceipt() throws Exception {
		Owner owner = devLogin("눈오리");
		mvc.perform(get("/api/mailboxes/{code}", owner.code()))
			.andExpect(jsonPath("$.nickname").value("눈오리"))
			.andExpect(jsonPath("$.accepting").value(true));

		MvcResult sent = mvc
			.perform(post("/api/mailboxes/{code}/letters", owner.code()).contentType(MediaType.APPLICATION_JSON)
				.content(letter(false, "눈사람 장인")))
			.andExpect(status().isCreated())
			.andExpect(jsonPath("$.to").value("눈오리"))
			.andExpect(jsonPath("$.senderName").value("눈사람 장인"))
			.andExpect(jsonPath("$.hintCount").value(2))
			.andExpect(jsonPath("$.music.melody.length()").value(3))
			.andReturn();
		String receiptId = JsonPath.read(sent.getResponse().getContentAsString(), "$.receiptId");

		mvc.perform(get("/api/receipts/{id}", receiptId))
			.andExpect(status().isOk())
			.andExpect(jsonPath("$.strokes.length()").value(2))
			.andExpect(jsonPath("$.strokes[0].pts[0].y").value(20.5));
		mvc.perform(get("/api/mailboxes/{code}", "nosuchcd")).andExpect(status().isNotFound());
	}

	@Test
	void lettersAreLockedUntilDeliveryAndClosedAfter() throws Exception {
		Owner owner = devLogin("겨울감자");
		send(owner.code(), letter(false, "눈사람 장인"));

		// 배달 전: 몇 통인지만 보인다.
		mvc.perform(get("/api/inbox").cookie(owner.cookie()))
			.andExpect(jsonPath("$.delivered").value(false))
			.andExpect(jsonPath("$.count").value(1))
			.andExpect(jsonPath("$.letters.length()").value(0));

		long id = letterId(owner, 0);
		clock.now = BEFORE;
		mvc.perform(get("/api/letters/{id}", id).cookie(owner.cookie()))
			.andExpect(status().isForbidden())
			.andExpect(jsonPath("$.code").value("NOT_DELIVERED"));
		mvc.perform(post("/api/letters/{id}/guesses", id).cookie(owner.cookie())
			.contentType(MediaType.APPLICATION_JSON)
			.content("{\"name\":\"눈사람 장인\"}")).andExpect(status().isForbidden());

		// 출발한 뒤 도착하기 전(0시 30초): 아직 못 읽고, 새 편지는 이미 받지 않는다.
		clock.now = DEPARTURE.plusSeconds(30);
		MvcResult flying = mvc.perform(get("/api/inbox").cookie(owner.cookie()))
			.andExpect(jsonPath("$.delivered").value(false))
			.andExpect(jsonPath("$.count").value(1))
			.andExpect(jsonPath("$.letters.length()").value(0))
			.andReturn();
		Instant arrivalAt = java.time.OffsetDateTime
			.parse(JsonPath.<String>read(flying.getResponse().getContentAsString(), "$.arrivalAt"))
			.toInstant();
		assertThat(arrivalAt).isBetween(DEPARTURE.plusSeconds(60), DEPARTURE.plusSeconds(300));
		mvc.perform(get("/api/letters/{id}", id).cookie(owner.cookie()))
			.andExpect(status().isForbidden())
			.andExpect(jsonPath("$.code").value("NOT_DELIVERED"));
		mvc.perform(post("/api/mailboxes/{code}/letters", owner.code()).contentType(MediaType.APPLICATION_JSON)
			.content(letter(true, null))).andExpect(status().isForbidden());

		// 도착 1초 전까지 잠겨 있고, 도착한 순간 열린다. 도착 시각은 다시 물어도 같다.
		clock.now = arrivalAt.minusSeconds(1);
		mvc.perform(get("/api/letters/{id}", id).cookie(owner.cookie())).andExpect(status().isForbidden());
		clock.now = arrivalAt;
		mvc.perform(get("/api/inbox").cookie(owner.cookie()))
			.andExpect(jsonPath("$.delivered").value(true))
			.andExpect(jsonPath("$.letters.length()").value(1));
		assertThat(java.time.OffsetDateTime
			.parse(JsonPath.<String>read(
					mvc.perform(get("/api/inbox").cookie(owner.cookie())).andReturn().getResponse().getContentAsString(),
					"$.arrivalAt"))
			.toInstant()).isEqualTo(arrivalAt);

		// 도착한 뒤: 열리고, 새 편지는 받지 않는다.
		clock.now = AFTER;
		mvc.perform(get("/api/letters/{id}", id).cookie(owner.cookie()))
			.andExpect(status().isOk())
			.andExpect(jsonPath("$.hints[0]").value("같은 반"))
			.andExpect(jsonPath("$.strokes.length()").value(2))
			.andExpect(jsonPath("$.note").doesNotExist())
			.andExpect(jsonPath("$.senderName").doesNotExist());
		mvc.perform(post("/api/mailboxes/{code}/letters", owner.code()).contentType(MediaType.APPLICATION_JSON)
			.content(letter(true, null)))
			.andExpect(status().isForbidden())
			.andExpect(jsonPath("$.code").value("CLOSED"));
	}

	@Test
	void guessRevealsNameOnExactMatchIgnoringSpacesAndCase() throws Exception {
		Owner owner = devLogin("겨울감자");
		send(owner.code(), letter(false, "Snow 장인"));
		long id = letterId(owner, 0);

		guess(owner, id, "루돌프").andExpect(jsonPath("$.guessStatus").value("guessing"))
			.andExpect(jsonPath("$.lives").value(2))
			.andExpect(jsonPath("$.senderName").doesNotExist());
		guess(owner, id, " snow장인 ").andExpect(jsonPath("$.guessStatus").value("revealed"))
			.andExpect(jsonPath("$.tries").value(2))
			.andExpect(jsonPath("$.senderName").value("Snow 장인"));
		guess(owner, id, "Snow 장인").andExpect(status().isConflict());

		mvc.perform(get("/api/inbox").cookie(owner.cookie()))
			.andExpect(jsonPath("$.letters[0].guessStatus").value("revealed"))
			.andExpect(jsonPath("$.letters[0].senderName").value("Snow 장인"));
	}

	@Test
	void threeWrongGuessesKeepSenderSecretForever() throws Exception {
		Owner owner = devLogin("겨울감자");
		send(owner.code(), letter(false, "눈사람 장인"));
		long id = letterId(owner, 0);

		guess(owner, id, "가").andExpect(jsonPath("$.lives").value(2));
		guess(owner, id, "나").andExpect(jsonPath("$.lives").value(1));
		// 일부만 맞는 이름은 정답이 아니다.
		guess(owner, id, "눈사람").andExpect(jsonPath("$.guessStatus").value("secret"))
			.andExpect(jsonPath("$.lives").value(0))
			.andExpect(jsonPath("$.senderName").doesNotExist());
		guess(owner, id, "눈사람 장인").andExpect(status().isConflict());
		mvc.perform(get("/api/letters/{id}", id).cookie(owner.cookie()))
			.andExpect(jsonPath("$.senderName").doesNotExist());
	}

	@Test
	void anonymousLetterCannotBeGuessed() throws Exception {
		Owner owner = devLogin("겨울감자");
		send(owner.code(), letter(true, "무시되는 이름"));
		long id = letterId(owner, 0);

		mvc.perform(get("/api/letters/{id}", id).cookie(owner.cookie()))
			.andExpect(jsonPath("$.guessStatus").value("none"));
		guess(owner, id, "무시되는 이름").andExpect(status().isConflict())
			.andExpect(jsonPath("$.code").value("NOT_GUESSABLE"));
	}

	@Test
	void othersCannotReadMyLetters() throws Exception {
		Owner owner = devLogin("겨울감자");
		Owner other = devLogin("남");
		send(owner.code(), letter(false, "눈사람 장인"));
		long id = letterId(owner, 0);

		mvc.perform(get("/api/letters/{id}", id).cookie(other.cookie())).andExpect(status().isNotFound());
		guess(other, id, "눈사람 장인").andExpect(status().isNotFound());
		mvc.perform(get("/api/letters/{id}", id)).andExpect(status().isUnauthorized());
		mvc.perform(get("/api/inbox").cookie(other.cookie())).andExpect(jsonPath("$.count").value(0));
	}

	@Test
	void invalidLettersAreRejected() throws Exception {
		Owner owner = devLogin("겨울감자");
		String url = "/api/mailboxes/" + owner.code() + "/letters";

		// 닉네임으로 보내면서 이름이 없다.
		mvc.perform(post(url).contentType(MediaType.APPLICATION_JSON).content(letter(false, " ")))
			.andExpect(status().isBadRequest());
		// 터무니없는 굵기
		mvc.perform(post(url).contentType(MediaType.APPLICATION_JSON)
			.content(letter(true, null).replace("\"w\": 7", "\"w\": 99"))).andExpect(status().isBadRequest());
		// 힌트가 너무 길다.
		mvc.perform(post(url).contentType(MediaType.APPLICATION_JSON)
			.content(letter(true, null).replace("안경 씀", "가".repeat(21)))).andExpect(status().isBadRequest());
		// 점이 상한(2만 개)을 넘는다.
		String points = "{\"x\":1,\"y\":1,\"t\":1},".repeat(20_001);
		String huge = """
				{"anonymous": true, "hints": ["", "", ""], "music": {"song": "silent", "melody": []},
				 "strokes": [{"w": 7, "start": 0, "pts": [%s]}]}
				""".formatted(points.substring(0, points.length() - 1));
		mvc.perform(post(url).contentType(MediaType.APPLICATION_JSON).content(huge))
			.andExpect(status().isContentTooLarge())
			.andExpect(jsonPath("$.code").value("TOO_LARGE"));
		// 그림도 글도 없으면 받지 않는다. 공백뿐인 쪽지는 없는 것으로 본다.
		mvc.perform(post(url).contentType(MediaType.APPLICATION_JSON).content(noteOnly(null)))
			.andExpect(status().isBadRequest());
		mvc.perform(post(url).contentType(MediaType.APPLICATION_JSON).content(noteOnly(" \\n ")))
			.andExpect(status().isBadRequest());
		// 쪽지는 100자까지
		mvc.perform(post(url).contentType(MediaType.APPLICATION_JSON).content(noteOnly("가".repeat(101))))
			.andExpect(status().isBadRequest());
		mvc.perform(post(url).contentType(MediaType.APPLICATION_JSON)
			.content(letter(true, null).replace("\"strokes\"", "\"note\": \"" + "가".repeat(101) + "\", \"strokes\"")))
			.andExpect(status().isBadRequest());
	}

	/** 창문은 비우고 쪽지만 쓴 편지. note는 JSON 문자열 안에 들어갈 모양으로 준다. */
	static String noteOnly(String note) {
		return """
				{"anonymous": true, "hints": ["", "", ""], "music": {"song": "silent", "melody": []},
				 "strokes": [], "note": %s}
				""".formatted(note == null ? "null" : "\"" + note + "\"");
	}

	@Test
	void noteIsDeliveredWithOrWithoutDrawing() throws Exception {
		Owner owner = devLogin("겨울감자");
		// 쪽지만 쓴 편지 (100자 꽉 채움, 줄바꿈 포함). 앞뒤 공백은 빼고 저장한다.
		String hundred = "가".repeat(49) + "\\n" + "나".repeat(50);
		send(owner.code(), noteOnly("  " + hundred + "  "));
		// 그림과 쪽지를 함께 쓴 편지
		send(owner.code(), letter(false, "눈사람 장인").replace("\"strokes\"", "\"note\": \"메리 크리스마스!\", \"strokes\""));

		// 배달 전 편지함에는 통수만 있고 쪽지는 어디에도 없다.
		mvc.perform(get("/api/inbox").cookie(owner.cookie()))
			.andExpect(jsonPath("$.count").value(2))
			.andExpect(jsonPath("$.letters.length()").value(0));

		long first = letterId(owner, 0);
		mvc.perform(get("/api/letters/{id}", first).cookie(owner.cookie()))
			.andExpect(status().isOk())
			.andExpect(jsonPath("$.strokes.length()").value(0))
			.andExpect(jsonPath("$.note").value("가".repeat(49) + "\n" + "나".repeat(50)));
		mvc.perform(get("/api/letters/{id}", letterId(owner, 1)).cookie(owner.cookie()))
			.andExpect(jsonPath("$.strokes.length()").value(2))
			.andExpect(jsonPath("$.note").value("메리 크리스마스!"));
		// 목록에는 쪽지가 실리지 않는다.
		mvc.perform(get("/api/inbox").cookie(owner.cookie())).andExpect(jsonPath("$.letters[0].note").doesNotExist());
	}

	org.springframework.test.web.servlet.ResultActions guess(Owner owner, long id, String name) throws Exception {
		clock.now = AFTER;
		return mvc.perform(post("/api/letters/{id}/guesses", id).cookie(owner.cookie())
			.contentType(MediaType.APPLICATION_JSON)
			.content("{\"name\":\"%s\"}".formatted(name)));
	}
}
