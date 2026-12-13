package com.santapost.common;

import java.io.IOException;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

/** 본문이 너무 큰 요청은 읽기 전에 거절한다. 편지 한 통의 획 데이터 상한(약 1MB)에 여유를 둔 값이다. */
@Component
class RequestSizeFilter extends OncePerRequestFilter {

	static final long MAX_BODY_BYTES = 2L * 1024 * 1024;

	@Override
	protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
			throws ServletException, IOException {
		if (request.getContentLengthLong() > MAX_BODY_BYTES) {
			response.setStatus(HttpStatus.CONTENT_TOO_LARGE.value());
			response.setContentType("application/json;charset=UTF-8");
			response.getWriter().write("{\"code\":\"TOO_LARGE\",\"message\":\"편지가 너무 커요\"}");
			return;
		}
		chain.doFilter(request, response);
	}
}
