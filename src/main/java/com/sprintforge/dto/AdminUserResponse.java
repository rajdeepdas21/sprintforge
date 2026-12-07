package com.sprintforge.dto;
import java.time.OffsetDateTime;
public record AdminUserResponse(Long id, String name, String email, String globalRole, OffsetDateTime createdAt) {}
