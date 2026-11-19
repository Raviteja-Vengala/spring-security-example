package com.example.enroll.course;

import jakarta.persistence.*;

@Entity
public class Course {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String title;

    /** Username of the instructor who owns this course. */
    @Column(nullable = false)
    private String instructor;

    protected Course() { }

    public Course(String title, String instructor) {
        this.title = title;
        this.instructor = instructor;
    }

    public Long getId() { return id; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public String getInstructor() { return instructor; }
}
