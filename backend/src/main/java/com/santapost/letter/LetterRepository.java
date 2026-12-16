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

	/**
	 * 편지함 목록의 한 줄에 필요한 값. 획 데이터(strokes)는 한 통이 1MB를 넘기도 해서 목록에서는 읽지 않는다.
	 * 편지를 통째로(Letter) 읽으면 편지가 많은 편지함 하나가 서버 메모리를 다 쓸 수 있다.
	 */
	record SummaryRow(Long id, String guessStatus, int guessTries, String senderName, String musicSong) {
	}

	List<SummaryRow> findSummariesByMailboxIdOrderById(Long mailboxId);

	long countByMailboxId(Long mailboxId);

	/** 추리 횟수를 동시에 올리지 못하게 행을 잠그고 읽는다. */
	@Lock(LockModeType.PESSIMISTIC_WRITE)
	@Query("select l from Letter l where l.id = :id")
	Optional<Letter> findForUpdate(Long id);
}
