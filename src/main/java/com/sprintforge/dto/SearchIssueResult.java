package com.sprintforge.dto;
public record SearchIssueResult(Long id, String title, String description, String status, String priority, Long projectId, String projectName, Long sprintId, Long assigneeId) {}
