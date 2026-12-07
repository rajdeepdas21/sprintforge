package com.sprintforge.controller;
import com.sprintforge.entity.AppNotification;
import com.sprintforge.service.NotificationService;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import java.util.List;
import java.util.Map;
@RestController @RequestMapping("/api/notifications")
public class NotificationController {
    private final NotificationService service;
    public NotificationController(NotificationService service) { this.service = service; }
    @GetMapping public List<AppNotification> list(@AuthenticationPrincipal String email) { return service.list(email); }
    @GetMapping("/unread-count") public Map<String, Long> unread(@AuthenticationPrincipal String email) { return Map.of("count", service.unreadCount(email)); }
    @PatchMapping("/{id}/read") public AppNotification read(@PathVariable Long id, @AuthenticationPrincipal String email) { return service.markRead(id, email); }
    @PostMapping("/read-all") public void readAll(@AuthenticationPrincipal String email) { service.markAllRead(email); }
}
