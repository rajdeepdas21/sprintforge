ALTER TABLE projects
    ADD COLUMN visibility VARCHAR(20) NOT NULL DEFAULT 'WORKSPACE',
    ADD CONSTRAINT chk_project_visibility
        CHECK (visibility IN ('WORKSPACE', 'RESTRICTED'));

CREATE TABLE project_members (
    project_id BIGINT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role VARCHAR(20) NOT NULL,
    joined_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (project_id, user_id),
    CONSTRAINT chk_project_member_role
        CHECK (role IN ('ADMIN', 'MEMBER', 'VIEWER'))
);

CREATE INDEX idx_project_members_user ON project_members(user_id);

ALTER TABLE sprints
    ADD COLUMN goal TEXT,
    ADD COLUMN lead_id BIGINT REFERENCES users(id) ON DELETE SET NULL;
