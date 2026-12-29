package com.learnhub.user.repository;

import com.learnhub.user.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface UserRepository extends JpaRepository<User, Long> {
    List<User> findByRole_Name(String roleName);
    long countByRole_Name(String roleName);
    long countByActiveTrue();
}
