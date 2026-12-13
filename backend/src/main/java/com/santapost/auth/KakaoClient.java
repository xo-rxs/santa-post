package com.santapost.auth;

/** 카카오 서버와의 통신. 테스트에서 바꿔 끼울 수 있게 인터페이스로 둔다. */
public interface KakaoClient {

	/** 인가 코드를 카카오 회원번호로 바꾼다. */
	long fetchKakaoId(String authorizationCode);
}
