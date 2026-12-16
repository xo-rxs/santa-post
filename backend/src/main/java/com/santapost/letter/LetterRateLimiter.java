package com.santapost.letter;

import java.net.InetAddress;
import java.net.UnknownHostException;
import java.time.Clock;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.concurrent.atomic.AtomicInteger;

import com.santapost.common.ApiException;
import com.santapost.common.SantaPostProperties;
import com.santapost.common.SantaPostProperties.LetterLimit;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

/**
 * 편지 도배를 막는 횟수 제한 (2026-12-14 결정).
 * 같은 주소에서 같은 편지함으로는 10분에 5통, 같은 주소에서 보내는 전체는 10분에 30통까지 받는다 (값은 santapost.letter-limit).
 *
 * <ul>
 * <li>접수된 편지만 센다. 검증에서 거절된 편지는 {@link Permit#release()}로 되돌린다.</li>
 * <li>서버 한 대의 메모리에만 둔다. 서버를 다시 띄우면 처음부터 세고, 보낸 주소는 어디에도 저장하지 않는다.</li>
 * <li>보낸 주소가 내부 주소(127.0.0.1, 10.x, 172.16~31.x, 192.168.x)면 세지 않는다. 앞단 프록시가 진짜 주소를 넘겨주지
 * 못하면 모든 요청이 한 주소로 보여 전체가 막히기 때문이다. 그럴 땐 제한 없이 받고 로그에 한 번 남긴다.</li>
 * </ul>
 */
@Component
class LetterRateLimiter {

	private static final Logger log = LoggerFactory.getLogger(LetterRateLimiter.class);

	/** 이만큼 부를 때마다 오래된 기록을 치운다. */
	private static final int SWEEP_EVERY = 500;

	/** 받은 편지 한 통의 자리. 그 편지가 결국 접수되지 않았으면 돌려준다. */
	interface Permit {

		Permit NOT_COUNTED = () -> {
		};

		void release();
	}

	private final Clock clock;

	private final LetterLimit limit;

	/** 키(주소, 또는 주소+편지함)마다 최근에 접수한 시각들 */
	private final Map<String, Deque<Long>> sent = new ConcurrentHashMap<>();

	private final AtomicInteger calls = new AtomicInteger();

	private final AtomicBoolean warned = new AtomicBoolean();

	LetterRateLimiter(Clock clock, SantaPostProperties props) {
		this.clock = clock;
		this.limit = props.letterLimit();
	}

	/** 한 통을 받을 자리를 잡는다. 제한을 넘었으면 429로 거절한다. */
	Permit acquire(String address, String mailboxCode) {
		if (!countable(address)) {
			if (warned.compareAndSet(false, true)) {
				log.warn("보낸 주소가 내부 주소({})라 편지 횟수 제한을 걸지 않습니다. 배포 서버에서 이 줄이 보이면 프록시 헤더 설정을 확인하세요.", address);
			}
			return Permit.NOT_COUNTED;
		}
		long now = clock.millis();
		String byAddress = address;
		String byMailbox = address + ' ' + mailboxCode;
		if (!take(byAddress, limit.perAddress(), now)) {
			throw tooMany();
		}
		if (!take(byMailbox, limit.perMailbox(), now)) {
			give(byAddress, now);
			throw tooMany();
		}
		if (calls.incrementAndGet() % SWEEP_EVERY == 0) {
			sweep(now);
		}
		return () -> {
			give(byAddress, now);
			give(byMailbox, now);
		};
	}

	private static ApiException tooMany() {
		return ApiException.tooMany("편지를 너무 자주 보내고 있어요. 잠시 뒤에 다시 보내 주세요");
	}

	private boolean take(String key, int max, long now) {
		boolean[] taken = new boolean[1];
		sent.compute(key, (k, times) -> {
			Deque<Long> q = times == null ? new ArrayDeque<>() : times;
			dropOld(q, now);
			if (q.size() < max) {
				q.addLast(now);
				taken[0] = true;
			}
			return q.isEmpty() ? null : q;
		});
		return taken[0];
	}

	private void give(String key, long at) {
		sent.computeIfPresent(key, (k, q) -> {
			q.removeLastOccurrence(at);
			return q.isEmpty() ? null : q;
		});
	}

	private void sweep(long now) {
		for (String key : sent.keySet()) {
			sent.computeIfPresent(key, (k, q) -> {
				dropOld(q, now);
				return q.isEmpty() ? null : q;
			});
		}
	}

	private void dropOld(Deque<Long> q, long now) {
		long oldest = now - limit.window().toMillis();
		while (!q.isEmpty() && q.peekFirst() <= oldest) {
			q.removeFirst();
		}
	}

	/** 밖에서 온 주소인지. 내부 주소나 읽을 수 없는 주소는 세지 않는다. */
	static boolean countable(String address) {
		if (address == null || address.isBlank()) {
			return false;
		}
		try {
			// 숫자로 된 주소만 넘어오므로 이름 조회는 일어나지 않는다.
			InetAddress a = InetAddress.getByName(address);
			byte[] raw = a.getAddress();
			boolean uniqueLocalV6 = raw.length == 16 && (raw[0] & 0xfe) == 0xfc;
			return !(a.isLoopbackAddress() || a.isSiteLocalAddress() || a.isLinkLocalAddress() || a.isAnyLocalAddress()
					|| uniqueLocalV6);
		}
		catch (UnknownHostException e) {
			return false;
		}
	}
}
