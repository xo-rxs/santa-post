package com.santapost.mailbox;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

public interface MailboxRepository extends JpaRepository<Mailbox, Long> {

	Optional<Mailbox> findByCode(String code);

	Optional<Mailbox> findByUserId(Long userId);

	boolean existsByCode(String code);
}
