package com.recurring.user.config;

import com.recurring.user.entity.User;
import com.recurring.user.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.util.List;

@Component
public class DataInitializer implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DataInitializer.class);

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Value("${admin.password:${ADMIN_PASSWORD:admin123}}")
    private String adminPassword;

    @Override
    public void run(String... args) throws Exception {
        // Ensure all existing users have a valid role assigned
        List<User> existingUsers = userRepository.findAll();
        for (User user : existingUsers) {
            if (user.getRole() == null || user.getRole().trim().isEmpty()) {
                user.setRole("ROLE_USER");
                userRepository.save(user);
            }
        }

        // Seed or update the admin account
        userRepository.findByUsername("admin").ifPresentOrElse(
                admin -> {
                    boolean updated = false;
                    if (!"ROLE_ADMIN".equals(admin.getRole())) {
                        admin.setRole("ROLE_ADMIN");
                        updated = true;
                    }
                    if (admin.getPassword() == null || admin.getPassword().isEmpty()) {
                        admin.setPassword(passwordEncoder.encode(adminPassword));
                        updated = true;
                    }
                    if (updated) {
                        userRepository.save(admin);
                    }
                    log.info("Admin account verified with ROLE_ADMIN");
                },
                () -> {
                    User admin = new User(
                            "admin",
                            "admin@recurring.com",
                            passwordEncoder.encode(adminPassword),
                            "ROLE_ADMIN"
                    );
                    userRepository.save(admin);
                    log.info("Default admin user created with ROLE_ADMIN");
                }
        );
    }
}
