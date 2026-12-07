package com.sprintforge.repository;
import com.sprintforge.entity.AppNotification;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
import java.time.OffsetDateTime;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;
public interface NotificationRepository extends JpaRepository<AppNotification, Long> {
    List<AppNotification> findTop100ByRecipientIdOrderByCreatedAtDesc(Long recipientId);
    long countByRecipientIdAndReadAtIsNull(Long recipientId);
    Optional<AppNotification> findByIdAndRecipientId(Long id, Long recipientId);
    void deleteByIdAndRecipientId(Long id, Long recipientId);
    boolean existsByRecipientIdAndIssueIdAndMessageAndCreatedAtAfter(Long recipientId, Long issueId, String message, OffsetDateTime after);
    @Modifying @Transactional @Query("UPDATE AppNotification n SET n.readAt = :now WHERE n.recipientId = :recipientId AND n.readAt IS NULL")
    int markAllRead(@Param("recipientId") Long recipientId, @Param("now") OffsetDateTime now);
}
