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
	 * @param jsKey 카카오 앱의 JavaScript 키. 편지함 링크를 카카오톡으로 공유할 때 화면이 쓴다. 숨기는 값이 아니다.
	 */
	public record Kakao(String clientId, String clientSecret, String redirectUri, String jsKey) {

		/** 화면에 내려 줄 JavaScript 키. 설정하지 않았으면 null */
		public String shareKey() {
			return jsKey == null || jsKey.isBlank() ? null : jsKey.strip();
		}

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
