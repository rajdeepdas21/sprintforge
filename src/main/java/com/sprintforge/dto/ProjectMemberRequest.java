package com.sprintforge.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;

public record ProjectMemberRequest(
        @NotNull Long userId,
        @Pattern(regexp = "ADMIN|MEMBER|VIEWER") String role
) {}
