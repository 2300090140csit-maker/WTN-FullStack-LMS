package com.learnhub.auth;

import com.learnhub.auth.dto.AuthDtos.*;
import com.learnhub.auth.entity.Role;
import com.learnhub.auth.entity.User;
import com.learnhub.auth.repository.RoleRepository;
import com.learnhub.auth.repository.UserRepository;
import com.learnhub.auth.security.JwtUtil;
import com.learnhub.auth.service.AuthService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

class AuthServiceTest {
    private UserRepository userRepository;
    private RoleRepository roleRepository;
    private PasswordEncoder passwordEncoder;
    private JwtUtil jwtUtil;
    private KafkaTemplate<String, String> kafkaTemplate;
    private AuthService authService;

    @BeforeEach
    void setUp() {
        userRepository = Mockito.mock(UserRepository.class);
        roleRepository = Mockito.mock(RoleRepository.class);
        passwordEncoder = new BCryptPasswordEncoder();
        jwtUtil = Mockito.mock(JwtUtil.class);
        kafkaTemplate = Mockito.mock(KafkaTemplate.class);
        authService = new AuthService(userRepository, roleRepository, passwordEncoder, jwtUtil, kafkaTemplate);
    }

    @Test
    void registerCreatesStudentAndReturnsToken() {
        RegisterRequest req = new RegisterRequest();
        req.fullName = "Test Student";
        req.email = "test@learnhub.edu";
        req.password = "secret123";
        req.role = "STUDENT";

        Role role = new Role("STUDENT");
        role.setId(3L);
        when(userRepository.existsByEmail("test@learnhub.edu")).thenReturn(false);
        when(roleRepository.findByName("STUDENT")).thenReturn(Optional.of(role));
        when(userRepository.save(any(User.class))).thenAnswer(inv -> {
            User u = inv.getArgument(0);
            u.setId(99L);
            return u;
        });
        when(jwtUtil.generateToken(any(User.class))).thenReturn("mock-jwt-token");

        AuthResponse res = authService.register(req);
        assertEquals("mock-jwt-token", res.token);
        assertEquals("STUDENT", res.user.role);
        assertEquals(99L, res.user.id);
    }

    @Test
    void loginRejectsWrongPassword() {
        Role role = new Role("STUDENT");
        User u = new User();
        u.setId(1L);
        u.setEmail("a@b.com");
        u.setPassword(passwordEncoder.encode("correct123"));
        u.setRole(role);
        u.setActive(true);
        when(userRepository.findByEmail("a@b.com")).thenReturn(Optional.of(u));

        LoginRequest req = new LoginRequest();
        req.email = "a@b.com";
        req.password = "wrongpass";
        assertThrows(IllegalArgumentException.class, () -> authService.login(req));
    }
}
