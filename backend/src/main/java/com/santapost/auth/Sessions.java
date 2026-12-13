package com.santapost.auth;

import com.santapost.common.ApiException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;

/** 로그인 상태는 서버 세션(쿠키)에 계정 id로 둔다. */
public final class Sessions {

	private static final String USER_ID = "userId";

	private Sessions() {
	}

	public static Long userId(HttpServletRequest request) {
		HttpSession session = request.getSession(false);
		return session == null ? null : (Long) session.getAttribute(USER_ID);
	}

	public static Long requireUserId(HttpServletRequest request) {
		Long id = userId(request);
		if (id == null) {
			throw ApiException.unauthorized();
		}
		return id;
	}

	static void signIn(HttpServletRequest request, Long userId) {
		request.getSession(true);
		// 로그인 전에 받은 세션 id를 그대로 쓰지 않는다.
		request.changeSessionId();
		request.getSession().setAttribute(USER_ID, userId);
	}
}
