package com.santapost.letter;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

interface LetterRepository extends JpaRepository<Letter, Long> {

	Optional<Letter> findByReceiptId(UUID receiptId);

	List<Letter> findByMailboxIdOrderById(Long mailboxId);

	long countByMailboxId(Long mailboxId);

	/** 추리 횟수를 동시에 올리지 못하게 행을 잠그고 읽는다. */
	@Lock(LockModeType.PESSIMISTIC_WRITE)
	@Query("select l from Letter l where l.id = :id")
	Optional<Letter> findForUpdate(Long id);
}
