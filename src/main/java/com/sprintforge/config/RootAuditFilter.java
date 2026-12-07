package com.sprintforge.config;
import com.sprintforge.entity.RootAuditEvent;
import com.sprintforge.repository.RootAuditRepository;
import com.sprintforge.repository.UserRepository;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;
import java.io.IOException;
import org.springframework.beans.factory.ObjectProvider;
@Component
public class RootAuditFilter extends OncePerRequestFilter {
    private final ObjectProvider<UserRepository> users; private final ObjectProvider<RootAuditRepository> audits;
    public RootAuditFilter(ObjectProvider<UserRepository> users, ObjectProvider<RootAuditRepository> audits) { this.users=users; this.audits=audits; }
    @Override protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain) throws ServletException, IOException {
        try { chain.doFilter(request,response); }
        finally {
            try {
                Authentication auth=SecurityContextHolder.getContext().getAuthentication();
                UserRepository userRepository = users.getIfAvailable();
                RootAuditRepository auditRepository = audits.getIfAvailable();
                if (userRepository != null && auditRepository != null && auth!=null && auth.isAuthenticated() && request.getRequestURI().startsWith("/api/")) {
                    userRepository.findByEmailIgnoreCase(auth.getName()).filter(u -> "ROOT".equals(u.getGlobalRole())).ifPresent(u -> {
                        RootAuditEvent event=new RootAuditEvent(); event.setActorId(u.getId()); event.setMethod(request.getMethod()); event.setRoute(request.getRequestURI()); event.setStatusCode(response.getStatus()); event.setSourceIp(request.getRemoteAddr()); auditRepository.save(event);
                    });
                }
            } catch (RuntimeException ignored) { /* Audit storage failures do not change the API response. */ }
        }
    }
}
