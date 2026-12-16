package com.santapost;

import static org.assertj.core.api.Assertions.assertThat;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;

import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.SpringBootTest.WebEnvironment;
import org.springframework.context.annotation.Import;

/**
 * 배포에서는 앞단 Caddy가 보낸 사람 주소를 X-Forwarded-For로 넘겨준다 (application-prod.yaml의
 * forward-headers-strategy: native). 편지 횟수 제한이 Caddy의 주소가 아니라 그 헤더의 주소로 세는지를
 * 실제 서버(Tomcat)를 띄워 확인한다. 이게 어긋나면 모든 사람이 한 주소로 세어진다.
 */
@Import(TestcontainersConfiguration.class)
@SpringBootTest(webEnvironment = WebEnvironment.RANDOM_PORT,
		properties = { "server.forward-headers-strategy=native", "santapost.dev-login=true",
				"santapost.letter-limit.per-mailbox=2" })
class ForwardedAddressTests {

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
}
