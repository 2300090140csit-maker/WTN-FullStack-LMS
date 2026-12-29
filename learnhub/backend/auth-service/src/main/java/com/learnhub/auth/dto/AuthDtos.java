package com.learnhub.auth.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public class AuthDtos {
    public static class RegisterRequest {
        @NotBlank(message = "Full name is required")
        public String fullName;
        @NotBlank @Email(message = "Valid email is required")
        public String email;
        @NotBlank @Size(min = 6, message = "Password must be at least 6 characters")
        public String password;
        public String role = "STUDENT";
        public String studentId;
        public String department = "CSE";
        public String phone;
    }

    public static class LoginRequest {
        @NotBlank @Email
        public String email;
        @NotBlank
        public String password;
    }

    public static class AuthResponse {
        public String token;
        public UserSummary user;

        public AuthResponse(String token, UserSummary user) {
            this.token = token;
            this.user = user;
        }
    }

    public static class UserSummary {
        public Long id;
        public String studentId;
        public String fullName;
        public String email;
        public String role;
        public String department;
        public String avatarInitials;

        public UserSummary(Long id, String studentId, String fullName, String email, String role, String department, String avatarInitials) {
            this.id = id;
            this.studentId = studentId;
            this.fullName = fullName;
            this.email = email;
            this.role = role;
            this.department = department;
            this.avatarInitials = avatarInitials;
        }
    }
}
