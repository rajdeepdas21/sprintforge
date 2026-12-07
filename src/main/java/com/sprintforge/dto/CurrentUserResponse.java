package com.sprintforge.dto;
import java.time.OffsetDateTime;
public record CurrentUserResponse(Long id, String name, String email, String globalRole, OffsetDateTime createdAt) {}
