package com.learnhub.auth.config;

import com.learnhub.auth.entity.Role;
import com.learnhub.auth.entity.User;
import com.learnhub.auth.repository.RoleRepository;
import com.learnhub.auth.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

@Component
public class DataSeeder implements CommandLineRunner {
    private static final Logger log = LoggerFactory.getLogger(DataSeeder.class);
    private final RoleRepository roleRepository;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public DataSeeder(RoleRepository roleRepository, UserRepository userRepository, PasswordEncoder passwordEncoder) {
        this.roleRepository = roleRepository;
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(String... args) {
        Role admin = roleRepository.findByName("ADMIN").orElseGet(() -> roleRepository.save(new Role("ADMIN")));
        Role instructor = roleRepository.findByName("INSTRUCTOR").orElseGet(() -> roleRepository.save(new Role("INSTRUCTOR")));
        Role student = roleRepository.findByName("STUDENT").orElseGet(() -> roleRepository.save(new Role("STUDENT")));

        seedUser("ADM00001", "System Administrator", "admin@learnhub.edu", "admin123", "Administration", "SA", admin);
        seedUser("FAC10042", "Dr. Ramesh Kumar", "instructor@learnhub.edu", "instructor123", "CSE", "RK", instructor);
        seedUser("2300030889", "Thota Naga Sai Gopal", "student@learnhub.edu", "student123", "CSE", "TG", student);
        log.info("Default LearnHub roles and demo accounts verified.");
    }

    private void seedUser(String sid, String name, String email, String pass, String dept, String initials, Role role) {
        if (!userRepository.existsByEmail(email)) {
            User u = new User();
            u.setStudentId(sid);
            u.setFullName(name);
            u.setEmail(email);
            u.setPassword(passwordEncoder.encode(pass));
            u.setDepartment(dept);
            u.setAvatarInitials(initials);
            u.setRole(role);
            u.setActive(true);
            userRepository.save(u);
        }
    }
}
