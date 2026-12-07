package com.sprintforge.entity;

import jakarta.persistence.*;
import java.time.OffsetDateTime;

@Entity
@Table(name = "notifications")
public class AppNotification {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    @Column(name = "recipient_id", nullable = false) private Long recipientId;
    @Column(name = "actor_id") private Long actorId;
    @Column(name = "issue_id") private Long issueId;
    @Column(nullable = false, length = 500) private String message;
    @Column(name = "read_at") private OffsetDateTime readAt;
    @Column(name = "created_at", nullable = false) private OffsetDateTime createdAt;
    @PrePersist void create() { createdAt = OffsetDateTime.now(); }
    public Long getId() { return id; }
    public Long getRecipientId() { return recipientId; }
    public void setRecipientId(Long value) { recipientId = value; }
    public Long getActorId() { return actorId; }
    public void setActorId(Long value) { actorId = value; }
    public Long getIssueId() { return issueId; }
    public void setIssueId(Long value) { issueId = value; }
    public String getMessage() { return message; }
    public void setMessage(String value) { message = value; }
    public OffsetDateTime getReadAt() { return readAt; }
    public void setReadAt(OffsetDateTime value) { readAt = value; }
    public OffsetDateTime getCreatedAt() { return createdAt; }
}
