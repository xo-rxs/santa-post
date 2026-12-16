package com.santapost.common;

import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStreamReader;
import java.nio.charset.Charset;
import java.nio.charset.StandardCharsets;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ReadListener;
import jakarta.servlet.ServletException;
import jakarta.servlet.ServletInputStream;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletRequestWrapper;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

/**
 * 본문이 너무 큰 요청을 거절한다. 편지 한 통의 획 데이터 상한(약 1.5MB)에 여유를 둔 값이다.
 *
 * <ul>
 * <li>길이를 밝힌 요청(Content-Length)은 읽기 전에 거절한다.</li>
 * <li>길이를 밝히지 않은 요청(chunked)은 읽다가 상한을 넘는 순간 끊는다. 이게 없으면 본문을 끝까지 메모리에 올린 뒤에야
 * 검증하게 된다. 그때 나는 {@link BodyTooLargeException}은 {@link ApiExceptionHandler}가 413으로 답한다.</li>
 * </ul>
 */
@Component
class RequestSizeFilter extends OncePerRequestFilter {

	static final long MAX_BODY_BYTES = 2L * 1024 * 1024;

	static final String TOO_LARGE_MESSAGE = "편지가 너무 커요";

	/** 본문을 읽다가 상한을 넘었다. */
	static class BodyTooLargeException extends IOException {

		BodyTooLargeException() {
			super("요청 본문이 " + MAX_BODY_BYTES + "바이트를 넘었다");
		}
	}

	@Override
	protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
			throws ServletException, IOException {
		if (request.getContentLengthLong() > MAX_BODY_BYTES) {
			response.setStatus(HttpStatus.CONTENT_TOO_LARGE.value());
			response.setContentType("application/json;charset=UTF-8");
			response.getWriter().write("{\"code\":\"TOO_LARGE\",\"message\":\"" + TOO_LARGE_MESSAGE + "\"}");
			return;
		}
		chain.doFilter(new LimitedRequest(request), response);
	}

	/** 본문을 어느 쪽으로 읽든(바이트·글자) 상한을 센다. */
	private static class LimitedRequest extends HttpServletRequestWrapper {

		private ServletInputStream stream;

		private BufferedReader reader;

		LimitedRequest(HttpServletRequest request) {
			super(request);
		}

		@Override
		public ServletInputStream getInputStream() throws IOException {
			if (stream == null) {
				stream = new LimitedStream(super.getInputStream());
			}
			return stream;
		}

		@Override
		public BufferedReader getReader() throws IOException {
			if (reader == null) {
				String encoding = getCharacterEncoding();
				Charset charset = encoding == null ? StandardCharsets.UTF_8 : Charset.forName(encoding);
				reader = new BufferedReader(new InputStreamReader(getInputStream(), charset));
			}
			return reader;
		}
	}

	private static class LimitedStream extends ServletInputStream {

		private final ServletInputStream in;

		private long count;

		LimitedStream(ServletInputStream in) {
			this.in = in;
		}

		private void counted(int bytes) throws IOException {
			count += bytes;
			if (count > MAX_BODY_BYTES) {
				throw new BodyTooLargeException();
			}
		}

		@Override
		public int read() throws IOException {
			int b = in.read();
			if (b >= 0) {
				counted(1);
			}
			return b;
		}

		@Override
		public int read(byte[] buffer, int offset, int length) throws IOException {
			int n = in.read(buffer, offset, length);
			if (n > 0) {
				counted(n);
			}
			return n;
		}

		@Override
		public int available() throws IOException {
			return in.available();
		}

		@Override
		public void close() throws IOException {
			in.close();
		}

		@Override
		public boolean isFinished() {
			return in.isFinished();
		}

		@Override
		public boolean isReady() {
			return in.isReady();
		}

		@Override
		public void setReadListener(ReadListener listener) {
			in.setReadListener(listener);
		}
	}
}
