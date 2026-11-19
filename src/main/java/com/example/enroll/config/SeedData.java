package com.example.enroll.config;

import com.example.enroll.course.Course;
import com.example.enroll.course.CourseRepository;
import com.example.enroll.enrollment.Enrollment;
import com.example.enroll.enrollment.EnrollmentRepository;
import com.example.enroll.user.AppUser;
import com.example.enroll.user.Role;
import com.example.enroll.user.UserRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Profile;
import org.springframework.security.crypto.password.PasswordEncoder;

/** Demo data. The passwords are for development only and are listed in the README. */
@Configuration
@Profile("!defaults & !prod")
public class SeedData {

    @Bean
    CommandLineRunner seed(UserRepository users, CourseRepository courses,
                           EnrollmentRepository enrollments, PasswordEncoder encoder) {
        return args -> {
            if (users.count() > 0) {
                return;
            }
            users.save(new AppUser("asha", encoder.encode("asha-dev-pw"),
                    Role.STUDENT));
            users.save(new AppUser("ravi", encoder.encode("ravi-dev-pw"),
                    Role.STUDENT));
            users.save(new AppUser("meera", encoder.encode("meera-dev-pw"),
                    Role.INSTRUCTOR));
            users.save(new AppUser("kiran", encoder.encode("kiran-dev-pw"),
                    Role.INSTRUCTOR));
            users.save(new AppUser("admin", encoder.encode("admin-dev-pw"),
                    Role.ADMIN));

            Course java = courses.save(new Course("Java Fundamentals", "meera"));
            courses.save(new Course("Spring Boot in Practice", "meera"));
            courses.save(new Course("SQL for Developers", "kiran"));

            enrollments.save(new Enrollment(java.getId(), "asha"));
        };
    }
}
