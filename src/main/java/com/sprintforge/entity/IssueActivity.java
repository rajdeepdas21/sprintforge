package com.sprintforge.entity;

import jakarta.persistence.*;
import java.time.OffsetDateTime;

@Entity
@Table(name = "issue_activity")
public class IssueActivity {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(name = "issue_id", nullable = false) private Long issueId;
    @Column(name = "actor_id", nullable = false) private Long actorId;
    @Column(nullable = false, length = 60) private String action;
    @Column(columnDefinition = "TEXT") private String details;
    @Column(name = "created_at", nullable = false) private OffsetDateTime createdAt;
    @PrePersist void create() { createdAt = OffsetDateTime.now(); }
    public Long getId() { return id; }
    public Long getIssueId() { return issueId; }
    public void setIssueId(Long value) { issueId = value; }
    public Long getActorId() { return actorId; }
    public void setActorId(Long value) { actorId = value; }
    public String getAction() { return action; }
    public void setAction(String value) { action = value; }
    public String getDetails() { return details; }
    public void setDetails(String value) { details = value; }
    public OffsetDateTime getCreatedAt() { return createdAt; }
}
