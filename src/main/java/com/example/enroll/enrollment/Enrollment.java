package com.example.enroll.enrollment;

import jakarta.persistence.*;

@Entity
@Table(uniqueConstraints = @UniqueConstraint(columnNames = {"courseId", "student"}))
public class Enrollment {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private Long courseId;

    /** Username of the enrolled student. */
    private String student;

    protected Enrollment() { }

    public Enrollment(Long courseId, String student) {
        this.courseId = courseId;
        this.student = student;
    }

    public Long getId() { return id; }
    public Long getCourseId() { return courseId; }
    public String getStudent() { return student; }
}
