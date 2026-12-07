package com.sprintforge.config;
import com.sprintforge.repository.UserRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.beans.factory.ObjectProvider;
@Configuration
public class RootRoleInitializer {
    @Bean ApplicationRunner synchronizeConfiguredRoot(ObjectProvider<UserRepository> usersProvider, @Value("${sprintforge.root-email:}") String rootEmail) {
        return args -> {
            if (rootEmail == null || rootEmail.isBlank()) return;
            UserRepository users = usersProvider.getIfAvailable();
            if (users == null) return;
            users.findAll().forEach(user -> {
                String role = user.getEmail().equalsIgnoreCase(rootEmail.trim()) ? "ROOT" : "USER";
                if (!role.equals(user.getGlobalRole())) { user.setGlobalRole(role); users.save(user); }
            });
        };
    }
}
