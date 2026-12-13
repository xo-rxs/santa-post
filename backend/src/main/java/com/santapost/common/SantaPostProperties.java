package com.santapost.common;

import java.time.Instant;
import java.time.OffsetDateTime;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * @param deliveryAt 썰매 출발 시각. 이 전에는 편지를 열 수 없고, 이 뒤에는 편지를 받지 않는다.
 * @param frontendUrl 로그인 뒤 돌아갈 프론트엔드 주소. 같은 주소로 서비스하면 비워 둔다.
 * @param devLogin 카카오 없이 로그인하는 개발용 API를 켤지. 로컬에서만 쓴다.
 */
@ConfigurationProperties("santapost")
public record SantaPostProperties(OffsetDateTime deliveryAt, String frontendUrl, boolean devLogin, Kakao kakao) {

	/**
	 * @param clientId 카카오 앱의 REST API 키
	 * @param clientSecret 카카오 앱에서 Client Secret을 켰을 때만
	 * @param redirectUri 카카오 앱에 등록한 Redirect URI (…/api/auth/kakao/callback)
	 */
	public record Kakao(String clientId, String clientSecret, String redirectUri) {

		public boolean configured() {
			return clientId != null && !clientId.isBlank() && redirectUri != null && !redirectUri.isBlank();
		}
	}

	public String frontend(String path) {
		return (frontendUrl == null ? "" : frontendUrl) + path;
	}

	public Instant deliveryInstant() {
		return deliveryAt.toInstant();
	}
}
