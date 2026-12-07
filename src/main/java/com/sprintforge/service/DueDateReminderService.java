package com.sprintforge.service;
import com.sprintforge.repository.IssueRepository;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import java.time.LocalDate;
@Service
public class DueDateReminderService {
    private final IssueRepository issues; private final NotificationService notifications;
    public DueDateReminderService(IssueRepository issues, NotificationService notifications) { this.issues=issues; this.notifications=notifications; }
    @Scheduled(cron="0 0 9 * * *", zone="Asia/Kolkata")
    public void remindAssignedPeopleOfDueIssues() {
        for (var issue : issues.findByDueDateAndStatusNotAndAssigneeIdIsNotNull(LocalDate.now(java.time.ZoneId.of("Asia/Kolkata")), "DONE")) notifications.notifyOncePerDay(issue.getAssigneeId(), issue.getId(), "Issue is due today: " + issue.getTitle());
    }
}
