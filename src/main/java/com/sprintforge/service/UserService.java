
package com.sprintforge.service;

import com.sprintforge.entity.User;
import com.sprintforge.repository.UserRepository;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.beans.factory.annotation.Value;
import java.util.Optional;
import com.sprintforge.entity.User;

@Service
public class UserService {

    private final UserRepository userRepository;

    public UserService(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    public Long getUserIdByEmail(String email) {
        User user = userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() ->
                        new UsernameNotFoundException("User not found"));

        return user.getId();
    }
    public User getUserByEmail(String email) {
    return userRepository.findByEmailIgnoreCase(email)
            .orElseThrow(() ->
                    new UsernameNotFoundException("User not found"));
}
    public boolean isRoot(String email) {
        return email != null && userRepository.findByEmailIgnoreCase(email.trim()).map(u -> "ROOT".equals(u.getGlobalRole())).orElse(false);
    }
    public boolean isRoot(Long userId) {
        return userRepository.findById(userId).map(u -> "ROOT".equals(u.getGlobalRole())).orElse(false);
    }
    public Optional<User> findUserByEmail(String email) { return userRepository.findByEmailIgnoreCase(email); }

}
