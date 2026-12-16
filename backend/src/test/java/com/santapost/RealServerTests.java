package com.santapost;

import static org.assertj.core.api.Assertions.assertThat;

import java.io.ByteArrayInputStream;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;

import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.SpringBootTest.WebEnvironment;
import org.springframework.context.annotation.Import;

/**
 * 실제 서버(Tomcat)를 띄워야 확인되는 것들.
 *
 * <ul>
 * <li>배포에서는 앞단 Caddy가 보낸 사람 주소를 X-Forwarded-For로 넘겨준다 (application-prod.yaml의
 * forward-headers-strategy: native). 편지 횟수 제한이 Caddy의 주소가 아니라 그 헤더의 주소로 세는지.
 * 이게 어긋나면 모든 사람이 한 주소로 세어진다.</li>
 * <li>길이를 밝히지 않고(chunked) 보낸 요청에도 본문 크기 상한이 걸리는지.</li>
 * </ul>
 */
@Import(TestcontainersConfiguration.class)
@SpringBootTest(webEnvironment = WebEnvironment.RANDOM_PORT,
		properties = { "server.forward-headers-strategy=native", "santapost.dev-login=true",
				"santapost.letter-limit.per-mailbox=2",
				// 이 테스트는 실제 시계로 돈다. 배달 시각(2026-12-25)이 지난 뒤에도 편지를 보낼 수 있게 먼 날짜로 둔다.
				"santapost.delivery-at=2099-12-25T00:00:00+09:00", "santapost.closes-at=2100-02-01T00:00:00+09:00" })
class RealServerTests {

	@Value("${local.server.port}")
	int port;

	final HttpClient http = HttpClient.newHttpClient();

	HttpResponse<String> post(String path, String body, String forwardedFor) throws Exception {
		HttpRequest.Builder request = HttpRequest.newBuilder(URI.create("http://127.0.0.1:" + port + path))
			.header("Content-Type", "application/json")
			.POST(HttpRequest.BodyPublishers.ofString(body));
		if (forwardedFor != null) {
			request.header("X-Forwarded-For", forwardedFor);
		}
		return http.send(request.build(), HttpResponse.BodyHandlers.ofString());
	}

	@Test
	void lettersAreCountedByForwardedAddress() throws Exception {
		HttpResponse<String> login = post("/api/auth/dev-login", "{\"nickname\":\"겨울감자\",\"account\":7001}", null);
		assertThat(login.statusCode()).isEqualTo(200);
		String letters = "/api/mailboxes/" + JsonPath.<String>read(login.body(), "$.mailbox.code") + "/letters";
		String letter = ApiFlowTests.noteOnly("안녕");

		// 같은 사람(같은 X-Forwarded-For)은 두 통까지 받고 세 번째는 막는다.
		assertThat(post(letters, letter, "203.0.113.50").statusCode()).isEqualTo(201);
		assertThat(post(letters, letter, "203.0.113.50").statusCode()).isEqualTo(201);
		HttpResponse<String> third = post(letters, letter, "203.0.113.50");
		assertThat(third.statusCode()).isEqualTo(429);
		assertThat(JsonPath.<String>read(third.body(), "$.code")).isEqualTo("TOO_MANY");

		// 다른 사람은 같은 프록시를 거쳐 와도 따로 센다.
		assertThat(post(letters, letter, "203.0.113.51").statusCode()).isEqualTo(201);
	}

	/** 본문 길이를 밝히지 않고(Transfer-Encoding: chunked) 보낸다. */
	HttpResponse<String> postChunked(String path, String body) throws Exception {
		byte[] bytes = body.getBytes(StandardCharsets.UTF_8);
		HttpRequest request = HttpRequest.newBuilder(URI.create("http://127.0.0.1:" + port + path))
			.version(HttpClient.Version.HTTP_1_1)
			.header("Content-Type", "application/json")
			.POST(HttpRequest.BodyPublishers.ofInputStream(() -> new ByteArrayInputStream(bytes)))
			.build();
		return http.send(request, HttpResponse.BodyHandlers.ofString());
	}

	@Test
	void bodyLimitAlsoAppliesWithoutContentLength() throws Exception {
		HttpResponse<String> login = post("/api/auth/dev-login", "{\"nickname\":\"겨울감자\",\"account\":7002}", null);
		assertThat(login.statusCode()).isEqualTo(200);
		String letters = "/api/mailboxes/" + JsonPath.<String>read(login.body(), "$.mailbox.code") + "/letters";
		String letter = ApiFlowTests.noteOnly("안녕");

		// 길이를 밝히지 않아도 작은 편지는 그대로 받는다.
		assertThat(postChunked(letters, letter).statusCode()).isEqualTo(201);

		// 앞에 공백을 2.5MB 붙여도 올바른 JSON이지만, 상한(2MB)을 넘는 순간 끊는다.
		HttpResponse<String> padded = postChunked(letters, " ".repeat(2_500_000) + letter);
		assertThat(padded.statusCode()).isEqualTo(413);
		assertThat(JsonPath.<String>read(padded.body(), "$.code")).isEqualTo("TOO_LARGE");

		// 접수된 것은 작은 편지 한 통뿐이다.
		HttpResponse<String> me = http.send(HttpRequest.newBuilder(URI.create("http://127.0.0.1:" + port + "/api/inbox"))
			.header("Cookie", login.headers().firstValue("Set-Cookie").orElseThrow().split(";")[0])
			.build(), HttpResponse.BodyHandlers.ofString());
		assertThat(JsonPath.<Integer>read(me.body(), "$.count")).isEqualTo(1);
	}
}
