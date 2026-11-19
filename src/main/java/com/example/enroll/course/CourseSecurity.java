package com.example.enroll.course;

import org.springframework.context.annotation.Profile;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Component;

/** Referenced from SpEL as @courseSecurity in @PreAuthorize. */
@Component("courseSecurity")
@Profile("!defaults")
public class CourseSecurity {

    private final CourseRepository courses;

    public CourseSecurity(CourseRepository courses) {
        this.courses = courses;
    }

    public boolean isOwner(Long courseId, Authentication authentication) {
        return courses.findById(courseId)
                .map(course -> course.getInstructor().equals(authentication.getName()))
                .orElse(false);
    }
}
