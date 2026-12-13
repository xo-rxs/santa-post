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

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@Column(name = "user_id", nullable = false, unique = true)
	private Long userId;

	@Column(nullable = false, unique = true, length = 8)
	private String code;

	@Column(nullable = false, length = NICKNAME_MAX)
	private String nickname;

	@Column(name = "created_at", nullable = false)
	private Instant createdAt;

	protected Mailbox() {
	}

	public Mailbox(Long userId, String code, String nickname, Instant now) {
		this.userId = userId;
		this.code = code;
		this.nickname = nickname;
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

	public void rename(String nickname) {
		this.nickname = nickname;
	}
}
