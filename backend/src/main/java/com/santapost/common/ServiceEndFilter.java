package com.santapost.common;

import java.io.IOException;
import java.time.Clock;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

/**
 * 서비스 종료 (2026-12-14 결정: 2027-01-31까지 연다).
 * 종료 시각(santapost.closes-at, 기본 2027-02-01 0시 KST)부터는 모든 API가 410 SERVICE_ENDED로 답하고,
 * 화면은 그 응답을 받으면 종료 화면만 보여준다. 데이터 삭제는 여기서 하지 않는다 (deploy/purge.sh를 직접 실행한다).
 */
@Component
@Order(Ordered.HIGHEST_PRECEDENCE)
class ServiceEndFilter extends OncePerRequestFilter {

	private final Clock clock;

	private final SantaPostProperties props;

	ServiceEndFilter(Clock clock, SantaPostProperties props) {
		this.clock = clock;
		this.props = props;
	}

	@Override
	protected boolean shouldNotFilter(HttpServletRequest request) {
		// 상태 확인(/actuator/health) 같은 API 밖의 주소는 그대로 둔다.
		return !request.getRequestURI().startsWith("/api/");
	}

	@Override
	protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
			throws ServletException, IOException {
		if (clock.instant().isBefore(props.closesInstant())) {
			chain.doFilter(request, response);
			return;
		}
		response.setStatus(HttpStatus.GONE.value());
		response.setContentType("application/json;charset=UTF-8");
		response.getWriter().write("{\"code\":\"SERVICE_ENDED\",\"message\":\"산타 우편은 문을 닫았어요\"}");
	}
}
