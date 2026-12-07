package com.sprintforge.service;

import com.sprintforge.entity.AppNotification;
import com.sprintforge.repository.NotificationRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import java.time.OffsetDateTime;
import java.util.List;

@Service
public class NotificationService {
    private final NotificationRepository repository;
    private final UserService users;
    public NotificationService(NotificationRepository repository, UserService users) { this.repository = repository; this.users = users; }
    public List<AppNotification> list(String email) { return repository.findTop100ByRecipientIdOrderByCreatedAtDesc(users.getUserIdByEmail(email)); }
    public long unreadCount(String email) { return repository.countByRecipientIdAndReadAtIsNull(users.getUserIdByEmail(email)); }
    public AppNotification markRead(Long id, String email) {
        Long userId = users.getUserIdByEmail(email);
        AppNotification item = repository.findByIdAndRecipientId(id, userId).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Notification not found"));
        if (item.getReadAt() == null) item.setReadAt(OffsetDateTime.now());
        return repository.save(item);
    }
    public void markAllRead(String email) {
        repository.markAllRead(users.getUserIdByEmail(email), OffsetDateTime.now());
    }
    public void notify(Long recipientId, Long actorId, Long issueId, String message) {
        if (recipientId == null || recipientId.equals(actorId)) return;
        AppNotification item = new AppNotification(); item.setRecipientId(recipientId); item.setActorId(actorId); item.setIssueId(issueId); item.setMessage(message); repository.save(item);
    }
    public void notifyOncePerDay(Long recipientId, Long issueId, String message) {
        if (!repository.existsByRecipientIdAndIssueIdAndMessageAndCreatedAtAfter(recipientId, issueId, message, OffsetDateTime.now().minusDays(1))) notify(recipientId, null, issueId, message);
    }
}
