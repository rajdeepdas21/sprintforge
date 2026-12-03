package com.sprintforge.repository;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;

@SpringBootTest
@Transactional
class ProjectVisibilityIntegrationTest {

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Autowired
    private ProjectRepository projectRepository;

    @Test
    void restrictedProjectIsVisibleOnlyToItsMembersAndWorkspaceAdmins() {
        String suffix = UUID.randomUUID().toString();
        Long ownerId = insertUser("owner-" + suffix);
        Long adminId = insertUser("admin-" + suffix);
        Long memberId = insertUser("member-" + suffix);
        Long outsiderId = insertUser("outsider-" + suffix);
        Long workspaceId = jdbcTemplate.queryForObject(
                "INSERT INTO workspaces(name, owner_id) VALUES (?, ?) RETURNING id",
                Long.class, "Workspace " + suffix, ownerId);
        jdbcTemplate.update("INSERT INTO workspace_members(workspace_id, user_id, role) VALUES (?, ?, 'OWNER')", workspaceId, ownerId);
        jdbcTemplate.update("INSERT INTO workspace_members(workspace_id, user_id, role) VALUES (?, ?, 'ADMIN')", workspaceId, adminId);
        jdbcTemplate.update("INSERT INTO workspace_members(workspace_id, user_id, role) VALUES (?, ?, 'MEMBER')", workspaceId, memberId);
        Long projectId = jdbcTemplate.queryForObject(
                "INSERT INTO projects(workspace_id, name, project_key) VALUES (?, ?, ?) RETURNING id",
                Long.class, workspaceId, "Project " + suffix, "P" + suffix.substring(0, 5).toUpperCase());

        assertTrue(projectRepository.isAccessibleByUser(projectId, memberId));
        assertFalse(projectRepository.isAccessibleByUser(projectId, outsiderId));

        jdbcTemplate.update("UPDATE projects SET visibility = 'RESTRICTED' WHERE id = ?", projectId);
        assertTrue(projectRepository.isAccessibleByUser(projectId, ownerId));
        assertTrue(projectRepository.isAccessibleByUser(projectId, adminId));
        assertFalse(projectRepository.isAccessibleByUser(projectId, memberId));

        jdbcTemplate.update("INSERT INTO project_members(project_id, user_id, role) VALUES (?, ?, 'VIEWER')", projectId, memberId);
        assertTrue(projectRepository.isAccessibleByUser(projectId, memberId));
        assertFalse(projectRepository.findAllByUserId(outsiderId).stream().anyMatch(project -> project.getId().equals(projectId)));
    }

    private Long insertUser(String prefix) {
        return jdbcTemplate.queryForObject(
                "INSERT INTO users(name, email, password_hash) VALUES (?, ?, ?) RETURNING id",
                Long.class, prefix, prefix + "@example.test", "not-a-login-password");
    }
}
