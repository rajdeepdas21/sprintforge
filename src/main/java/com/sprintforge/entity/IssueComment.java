package com.sprintforge.entity;

import jakarta.persistence.*;
import java.time.OffsetDateTime;

@Entity
@Table(name = "issue_comments")
public class IssueComment {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(name = "issue_id", nullable = false) private Long issueId;
    @Column(name = "author_id", nullable = false) private Long authorId;
    @Column(nullable = false, columnDefinition = "TEXT") private String body;
    @Column(name = "created_at", nullable = false) private OffsetDateTime createdAt;
    @Column(name = "updated_at", nullable = false) private OffsetDateTime updatedAt;
    @PrePersist void create() { createdAt = OffsetDateTime.now(); updatedAt = createdAt; }
    @PreUpdate void update() { updatedAt = OffsetDateTime.now(); }
    public Long getId() { return id; }
    public Long getIssueId() { return issueId; }
    public void setIssueId(Long value) { issueId = value; }
    public Long getAuthorId() { return authorId; }
    public void setAuthorId(Long value) { authorId = value; }
    public String getBody() { return body; }
    public void setBody(String value) { body = value; }
    public OffsetDateTime getCreatedAt() { return createdAt; }
    public OffsetDateTime getUpdatedAt() { return updatedAt; }
}
