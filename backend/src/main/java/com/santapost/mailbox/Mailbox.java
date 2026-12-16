package com.santapost.mailbox;

import java.time.Instant;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/** 편지함. 계정 하나에 하나. */
@Entity
@Table(name = "mailboxes")
public class Mailbox {

	public static final int NICKNAME_MAX = 12;

	/** 썰매는 출발하고 2~5분 사이에 도착한다. */
	public static final int ARRIVAL_MIN_SECONDS = 120;

	public static final int ARRIVAL_MAX_SECONDS = 300;

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@Column(name = "user_id", nullable = false, unique = true)
	private Long userId;

	@Column(nullable = false, unique = true, length = 8)
	private String code;

	@Column(nullable = false, length = NICKNAME_MAX)
	private String nickname;

	/** 받는 사람 위치(0.1도 단위). 아직 고르지 않았으면 둘 다 null. */
	@Column(name = "home_lat")
	private Double homeLat;

	@Column(name = "home_lon")
	private Double homeLon;

	/** 배달 시각에서 몇 초 뒤에 썰매가 도착하는지. 편지함을 만들 때 한 번 정한다. */
	@Column(name = "arrival_offset_seconds", nullable = false)
	private int arrivalOffsetSeconds;

	@Column(name = "created_at", nullable = false)
	private Instant createdAt;

	protected Mailbox() {
	}

	public Mailbox(Long userId, String code, String nickname, int arrivalOffsetSeconds, Instant now) {
		this.userId = userId;
		this.code = code;
		this.nickname = nickname;
		this.arrivalOffsetSeconds = arrivalOffsetSeconds;
		this.createdAt = now;
	}

	public Long getId() {
		return id;
	}

	public Long getUserId() {
		return userId;
	}

	public String getCode() {
		return code;
	}

	public String getNickname() {
		return nickname;
	}

	public Double getHomeLat() {
		return homeLat;
	}

	public Double getHomeLon() {
		return homeLon;
	}

	/** 이 편지함에 썰매가 도착하는 시각. 이때부터 편지를 읽을 수 있다. */
	public Instant arrivalAt(Instant departure) {
		return departure.plusSeconds(arrivalOffsetSeconds);
	}

	public void rename(String nickname) {
		this.nickname = nickname;
	}

	public void moveHome(double lat, double lon) {
		this.homeLat = lat;
		this.homeLon = lon;
	}
}
