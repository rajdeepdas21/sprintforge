
package com.sprintforge.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;
import java.util.Set;

public class CreateIssueRequest {

    @NotNull(message = "Project ID is required")
    private Long projectId;

    @NotBlank(message = "Issue title is required")
    @Size(max = 200, message = "Issue title cannot exceed 200 characters")
    private String title;

    private String description;

    @Size(max = 20, message = "Priority cannot exceed 20 characters")
    private String priority = "MEDIUM";
    private LocalDate dueDate;
    private Set<@Size(max = 40) String> labels;

    public CreateIssueRequest() {
    }

    public Long getProjectId() {
        return projectId;
    }

    public void setProjectId(Long projectId) {
        this.projectId = projectId;
    }

    public String getTitle() {
        return title;
    }

    public void setTitle(String title) {
        this.title = title;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public String getPriority() {
        return priority;
    }

    public void setPriority(String priority) {
        this.priority = priority;
    }
    public LocalDate getDueDate() { return dueDate; }
    public void setDueDate(LocalDate dueDate) { this.dueDate = dueDate; }
    public Set<String> getLabels() { return labels; }
    public void setLabels(Set<String> labels) { this.labels = labels; }
}
