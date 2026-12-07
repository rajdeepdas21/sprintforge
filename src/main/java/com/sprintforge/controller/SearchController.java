package com.sprintforge.controller;
import com.sprintforge.dto.SearchIssueResult;
import com.sprintforge.service.SearchService;
import org.springframework.data.domain.Page;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import java.util.Map;
@RestController @RequestMapping("/api")
public class SearchController {
    private final SearchService service;
    public SearchController(SearchService service) { this.service = service; }
    @GetMapping("/search") public Page<SearchIssueResult> search(@RequestParam String q, @RequestParam(defaultValue="0") int page, @RequestParam(defaultValue="20") int size, @AuthenticationPrincipal String email) { return service.search(q, email, page, size); }
    @GetMapping("/reports/projects/{projectId}") public Map<String,Object> report(@PathVariable Long projectId, @AuthenticationPrincipal String email) { return service.projectReport(projectId, email); }
}
