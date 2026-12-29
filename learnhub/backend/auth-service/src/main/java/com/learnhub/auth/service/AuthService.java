package com.learnhub.auth.service;

import com.learnhub.auth.dto.AuthDtos.*;
import com.learnhub.auth.entity.Role;
import com.learnhub.auth.entity.User;
import com.learnhub.auth.repository.RoleRepository;
import com.learnhub.auth.repository.UserRepository;
import com.learnhub.auth.security.JwtUtil;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Locale;

@Service
public class AuthService {
    private static final Logger log = LoggerFactory.getLogger(AuthService.class);

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtUtil jwtUtil;
    private final KafkaTemplate<String, String> kafkaTemplate;

    public AuthService(UserRepository userRepository, RoleRepository roleRepository,
                       PasswordEncoder passwordEncoder, JwtUtil jwtUtil,
                       KafkaTemplate<String, String> kafkaTemplate) {
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtUtil = jwtUtil;
        this.kafkaTemplate = kafkaTemplate;
    }

    @Transactional
    public AuthResponse register(RegisterRequest req) {
        String email = req.email.trim().toLowerCase(Locale.ROOT);
        if (userRepository.existsByEmail(email)) {
            throw new IllegalArgumentException("An account with this email already exists.");
        }

        String roleName = (req.role == null || req.role.isBlank()) ? "STUDENT" : req.role.trim().toUpperCase(Locale.ROOT);
        if (!roleName.equals("ADMIN") && !roleName.equals("INSTRUCTOR") && !roleName.equals("STUDENT")) {
            roleName = "STUDENT";
        }
        String finalRoleName = roleName;
        Role role = roleRepository.findByName(finalRoleName)
                .orElseGet(() -> roleRepository.save(new Role(finalRoleName)));

        User user = new User();
        user.setFullName(req.fullName.trim());
        user.setEmail(email);
        user.setPassword(passwordEncoder.encode(req.password));
        user.setDepartment(req.department != null && !req.department.isBlank() ? req.department.trim() : "CSE");
        user.setPhone(req.phone);
        user.setRole(role);
        user.setActive(true);
        user.setAvatarInitials(computeInitials(req.fullName));

        String sid = req.studentId != null && !req.studentId.isBlank()
                ? req.studentId.trim()
                : generateId(finalRoleName);
        if (userRepository.existsByStudentId(sid)) {
            sid = generateId(finalRoleName);
        }
        user.setStudentId(sid);

        User saved = userRepository.save(user);
        String token = jwtUtil.generateToken(saved);
        publishUserRegisteredEvent(saved);
        log.info("Registered user {} with role {}", saved.getEmail(), finalRoleName);
        return new AuthResponse(token, toSummary(saved));
    }

    public AuthResponse login(LoginRequest req) {
        String email = req.email.trim().toLowerCase(Locale.ROOT);
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new IllegalArgumentException("Invalid email or password."));
        if (!Boolean.TRUE.equals(user.getActive())) {
            throw new IllegalStateException("Your account is deactivated. Contact administrator.");
        }
        if (!passwordEncoder.matches(req.password, user.getPassword())) {
            throw new IllegalArgumentException("Invalid email or password.");
        }
        String token = jwtUtil.generateToken(user);
        log.info("User logged in: {}", user.getEmail());
        return new AuthResponse(token, toSummary(user));
    }

    public UserSummary getCurrentUser(String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new IllegalArgumentException("User not found."));
        return toSummary(user);
    }

    private void publishUserRegisteredEvent(User user) {
        try {
            String payload = String.format(
                    "{\"userId\":%d,\"title\":\"Welcome to LearnHub\",\"message\":\"Hi %s, your %s account (%s) is ready.\",\"type\":\"WELCOME\"}",
                    user.getId(), user.getFullName().replace("\"", ""), user.getRole().getName(), user.getStudentId());
            kafkaTemplate.send("learnhub-notifications", payload);
        } catch (Exception ex) {
            log.warn("Kafka notification skipped (broker unavailable): {}", ex.getMessage());
        }
    }

    private String computeInitials(String name) {
        String[] parts = name.trim().split("\\s+");
        if (parts.length == 1) return parts[0].substring(0, Math.min(2, parts[0].length())).toUpperCase(Locale.ROOT);
        return ("" + parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase(Locale.ROOT);
    }

    private String generateId(String role) {
        String prefix = role.equals("ADMIN") ? "ADM" : role.equals("INSTRUCTOR") ? "FAC" : "23000";
        return prefix + String.format("%05d", (int) (Math.random() * 90000) + 10000);
    }

    private UserSummary toSummary(User u) {
        return new UserSummary(u.getId(), u.getStudentId(), u.getFullName(), u.getEmail(),
                u.getRole().getName(), u.getDepartment(), u.getAvatarInitials());
    }
}
