package com.santapost.auth;

import java.util.Map;

import com.santapost.common.SantaPostProperties;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.RestClient;

/**
 * 카카오 로그인 REST API.
 * 인가 코드 → 토큰(kauth.kakao.com/oauth/token) → 회원번호(kapi.kakao.com/v2/user/me).
 * 토큰은 회원번호를 얻는 데만 쓰고 저장하지 않는다.
 */
@Component
class KakaoRestClient implements KakaoClient {

	static final String AUTHORIZE_URL = "https://kauth.kakao.com/oauth/authorize";
	private static final String TOKEN_URL = "https://kauth.kakao.com/oauth/token";
	private static final String ME_URL = "https://kapi.kakao.com/v2/user/me";

	private final SantaPostProperties.Kakao kakao;
	private final RestClient http = RestClient.create();

	KakaoRestClient(SantaPostProperties props) {
		this.kakao = props.kakao();
	}

	@Override
	public long fetchKakaoId(String authorizationCode) {
		MultiValueMap<String, String> form = new LinkedMultiValueMap<>();
		form.add("grant_type", "authorization_code");
		form.add("client_id", kakao.clientId());
		form.add("redirect_uri", kakao.redirectUri());
		form.add("code", authorizationCode);
		if (kakao.clientSecret() != null && !kakao.clientSecret().isBlank()) {
			form.add("client_secret", kakao.clientSecret());
		}
		Map<?, ?> token = http.post().uri(TOKEN_URL).contentType(MediaType.APPLICATION_FORM_URLENCODED).body(form)
				.retrieve().body(Map.class);
		Object accessToken = token == null ? null : token.get("access_token");
		if (accessToken == null) {
			throw new IllegalStateException("카카오가 토큰을 주지 않았다");
		}
		Map<?, ?> me = http.get().uri(ME_URL).header("Authorization", "Bearer " + accessToken).retrieve()
				.body(Map.class);
		Object id = me == null ? null : me.get("id");
		if (!(id instanceof Number n)) {
			throw new IllegalStateException("카카오가 회원번호를 주지 않았다");
		}
		return n.longValue();
	}
}
