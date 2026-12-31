package com.gamage.sms.repository;

import com.gamage.sms.entity.Course;
import com.gamage.sms.entity.CourseStatus;
import com.gamage.sms.entity.EnrollmentStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.lang.Nullable;

import java.util.List;
import java.util.Optional;

public interface CourseRepository extends JpaRepository<Course, Long>, JpaSpecificationExecutor<Course> {

    @Override
    @EntityGraph(attributePaths = {"instructorUser"})
    Page<Course> findAll(@Nullable Specification<Course> spec, Pageable pageable);

    boolean existsByCourseCodeIgnoreCase(String courseCode);

    boolean existsByCourseCodeIgnoreCaseAndIdNot(String courseCode, Long id);

    long countByStatus(CourseStatus status);

    @Query("SELECT c FROM Course c LEFT JOIN FETCH c.instructorUser WHERE c.id = :id")
    Optional<Course> findByIdWithInstructor(@Param("id") Long id);

    @Query("SELECT c FROM Course c LEFT JOIN FETCH c.instructorUser ORDER BY c.id ASC")
    List<Course> findAllWithInstructor();

    @Query("SELECT c FROM Course c LEFT JOIN FETCH c.instructorUser WHERE c.status = :status ORDER BY c.id ASC")
    List<Course> findByStatusWithInstructor(@Param("status") CourseStatus status);

    @Query("""
            SELECT c, (SELECT COUNT(e) FROM Enrollment e WHERE e.course.id = c.id AND e.status <> :droppedStatus)
            FROM Course c
            LEFT JOIN FETCH c.instructorUser
            WHERE c.status = :status
            ORDER BY c.id ASC
            """)
    List<Object[]> findByStatusWithInstructorAndActiveCount(
            @Param("status") CourseStatus status,
            @Param("droppedStatus") EnrollmentStatus droppedStatus
    );

    @Query("""
            SELECT c.id, c.courseCode, c.title, c.department, c.maxCapacity, c.status,
                   COUNT(CASE WHEN e.status <> :droppedStatus THEN 1 ELSE NULL END),
                   COUNT(e.id)
            FROM Course c
            LEFT JOIN c.enrollments e
            GROUP BY c.id, c.courseCode, c.title, c.department, c.maxCapacity, c.status
            """)
    List<Object[]> summarizeCourseEnrollments(@Param("droppedStatus") EnrollmentStatus droppedStatus);

    @Query("SELECT c.id FROM Course c LEFT JOIN c.instructorUser iu WHERE iu.id = :userId OR LOWER(c.instructorName) = LOWER(:fullName)")
    List<Long> findCourseIdsByInstructor(@Param("userId") Long userId, @Param("fullName") String fullName);

    @Query("SELECT c FROM Course c LEFT JOIN FETCH c.instructorUser iu WHERE iu.id = :userId OR LOWER(c.instructorName) = LOWER(:fullName) ORDER BY c.id ASC")
    List<Course> findByInstructorWithDetails(@Param("userId") Long userId, @Param("fullName") String fullName);
}
