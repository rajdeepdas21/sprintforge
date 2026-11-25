import { useState, type DragEvent } from "react";

export type BoardIssue = {
  id: number;
  title: string;
  description: string | null;
  status: string;
  priority: string;
  sprintId: number | null;
  assigneeId: number | null;
};

export type BoardSprint = {
  id: number;
  name: string;
};

export type BoardMember = {
  userId: number;
  name: string;
};

type IssueBoardProps = {
  issues: BoardIssue[];
  sprints: BoardSprint[];
  members: BoardMember[];
  canEditIssues: boolean;
  pendingIssueId: number | undefined;
  onStatusChange: (issueId: number, status: string) => void;
};

// Keep this order consistent with the issue statuses supported by the backend.
const BOARD_COLUMNS = [
  { status: "TODO", title: "To Do" },
  { status: "IN_PROGRESS", title: "In Progress" },
  { status: "IN_REVIEW", title: "In Review" },
  { status: "DONE", title: "Done" },
] as const;

const ISSUE_STATUSES = BOARD_COLUMNS.map((column) => column.status);

function formatStatus(status: string) {
  return status.replaceAll("_", " ");
}

export default function IssueBoard({
  issues,
  sprints,
  members,
  canEditIssues,
  pendingIssueId,
  onStatusChange,
}: IssueBoardProps) {
  const [draggedIssueId, setDraggedIssueId] = useState<number | null>(null);

  const sprintNames = new Map(
    sprints.map((sprint) => [sprint.id, sprint.name]),
  );
  const memberNames = new Map(
    members.map((member) => [member.userId, member.name]),
  );

  // Move a card when it is dropped into a different status column.
  function handleDrop(event: DragEvent<HTMLDivElement>, newStatus: string) {
    event.preventDefault();

    const issueId = Number(event.dataTransfer.getData("text/plain"));
    const issue = issues.find((item) => item.id === issueId);

    if (!issue || issue.status === newStatus) {
      setDraggedIssueId(null);
      return;
    }

    onStatusChange(issue.id, newStatus);
    setDraggedIssueId(null);
  }

  return (
    <div className="kanban-board" aria-label="Issues grouped by status">
      {BOARD_COLUMNS.map((column) => {
        const columnIssues = issues.filter(
          (issue) => issue.status === column.status,
        );

        return (
          <section className="kanban-column" key={column.status}>
            <header className="kanban-column-header">
              <h3>{column.title}</h3>
              <span>{columnIssues.length}</span>
            </header>

            <div
              className="kanban-card-list"
              onDragOver={(event) => event.preventDefault()}
              onDrop={(event) => handleDrop(event, column.status)}
            >
              {columnIssues.map((issue) => (
                <article
                  className={`kanban-card ${
                    draggedIssueId === issue.id ? "is-dragging" : ""
                  }`}
                  draggable={canEditIssues}
                  key={issue.id}
                  onDragEnd={() => setDraggedIssueId(null)}
                  onDragStart={(event) => {
                    event.dataTransfer.setData("text/plain", String(issue.id));
                    event.dataTransfer.effectAllowed = "move";
                    setDraggedIssueId(issue.id);
                  }}
                >
                  <h4>{issue.title}</h4>
                  <p>{issue.description || "No description"}</p>

                  <div className="kanban-card-details">
                    <span className="issue-priority">{issue.priority}</span>
                    <span>
                      {issue.sprintId === null
                        ? "Backlog"
                        : (sprintNames.get(issue.sprintId) ?? "Sprint")}
                    </span>
                    <span>
                      {issue.assigneeId === null
                        ? "Unassigned"
                        : (memberNames.get(issue.assigneeId) ??
                          "Workspace member")}
                    </span>
                  </div>

                  {canEditIssues && (
                    <label className="kanban-status-control">
                      Move issue
                      <select
                        aria-label={`Status for ${issue.title}`}
                        disabled={pendingIssueId === issue.id}
                        onChange={(event) =>
                          onStatusChange(issue.id, event.target.value)
                        }
                        value={issue.status}
                      >
                        {ISSUE_STATUSES.map((status) => (
                          <option key={status} value={status}>
                            {formatStatus(status)}
                          </option>
                        ))}
                      </select>
                    </label>
                  )}
                </article>
              ))}

              {columnIssues.length === 0 && (
                <p className="kanban-empty-column">No issues here</p>
              )}
            </div>
          </section>
        );
      })}
    </div>
  );
}
