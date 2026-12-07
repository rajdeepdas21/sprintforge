package com.sprintforge.entity;

import jakarta.persistence.*;
import java.time.OffsetDateTime;

@Entity
@Table(name = "invitations")
public class Invitation {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    @Column(nullable = false, unique = true, length = 64) private String token;
    @Column(nullable = false, length = 255) private String email;
    @Column(name = "workspace_id", nullable = false) private Long workspaceId;
    @Column(name = "project_id") private Long projectId;
    @Column(nullable = false, length = 20) private String role;
    @Column(name = "invited_by", nullable = false) private Long invitedBy;
    @Column(nullable = false, length = 20) private String status = "PENDING";
    @Column(name = "expires_at", nullable = false) private OffsetDateTime expiresAt;
    @Column(name = "created_at", nullable = false) private OffsetDateTime createdAt;
    @PrePersist void create() { createdAt = OffsetDateTime.now(); }
    public Long getId() { return id; }
    public String getToken() { return token; }
    public void setToken(String value) { token = value; }
    public String getEmail() { return email; }
    public void setEmail(String value) { email = value; }
    public Long getWorkspaceId() { return workspaceId; }
    public void setWorkspaceId(Long value) { workspaceId = value; }
    public Long getProjectId() { return projectId; }
    public void setProjectId(Long value) { projectId = value; }
    public String getRole() { return role; }
    public void setRole(String value) { role = value; }
    public Long getInvitedBy() { return invitedBy; }
    public void setInvitedBy(Long value) { invitedBy = value; }
    public String getStatus() { return status; }
    public void setStatus(String value) { status = value; }
    public OffsetDateTime getExpiresAt() { return expiresAt; }
    public void setExpiresAt(OffsetDateTime value) { expiresAt = value; }
    public OffsetDateTime getCreatedAt() { return createdAt; }
}
