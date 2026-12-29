package com.learnhub.user.service;

import com.learnhub.user.entity.User;
import com.learnhub.user.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;

@Service
public class UserService {
    private final UserRepository userRepository;

    public UserService(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    public List<Map<String, Object>> getAllUsers(String role) {
        List<User> users = (role != null && !role.isBlank())
                ? userRepository.findByRole_Name(role.toUpperCase(Locale.ROOT))
                : userRepository.findAll();
        return users.stream().map(this::toDto).toList();
    }

    public Map<String, Object> getUserById(Long id) {
        User u = userRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("User not found: " + id));
        return toDto(u);
    }

    @Transactional
    public Map<String, Object> updateProfile(Long id, Map<String, Object> updates) {
        User u = userRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("User not found: " + id));
        if (updates.containsKey("fullName") && updates.get("fullName") != null) {
            u.setFullName(String.valueOf(updates.get("fullName")).trim());
        }
        if (updates.containsKey("department")) {
            u.setDepartment(String.valueOf(updates.get("department")).trim());
        }
        if (updates.containsKey("phone")) {
            u.setPhone(String.valueOf(updates.get("phone")).trim());
        }
        if (updates.containsKey("bio")) {
            u.setBio(String.valueOf(updates.get("bio")));
        }
        if (updates.containsKey("active") && updates.get("active") instanceof Boolean b) {
            u.setActive(b);
        }
        return toDto(userRepository.save(u));
    }

    @Transactional
    public Map<String, Object> toggleActive(Long id) {
        User u = userRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("User not found: " + id));
        u.setActive(!Boolean.TRUE.equals(u.getActive()));
        return toDto(userRepository.save(u));
    }

    @Transactional
    public void deleteUser(Long id) {
        if (!userRepository.existsById(id)) {
            throw new IllegalArgumentException("User not found: " + id);
        }
        userRepository.deleteById(id);
    }

    public Map<String, Object> getStats() {
        Map<String, Object> stats = new LinkedHashMap<>();
        stats.put("totalUsers", userRepository.count());
        stats.put("students", userRepository.countByRole_Name("STUDENT"));
        stats.put("instructors", userRepository.countByRole_Name("INSTRUCTOR"));
        stats.put("admins", userRepository.countByRole_Name("ADMIN"));
        stats.put("activeUsers", userRepository.countByActiveTrue());
        return stats;
    }

    private Map<String, Object> toDto(User u) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", u.getId());
        m.put("studentId", u.getStudentId());
        m.put("fullName", u.getFullName());
        m.put("email", u.getEmail());
        m.put("department", u.getDepartment());
        m.put("phone", u.getPhone());
        m.put("bio", u.getBio());
        m.put("avatarInitials", u.getAvatarInitials());
        m.put("role", u.getRole() != null ? u.getRole().getName() : "STUDENT");
        m.put("active", u.getActive());
        m.put("createdAt", u.getCreatedAt());
        return m;
    }
}
