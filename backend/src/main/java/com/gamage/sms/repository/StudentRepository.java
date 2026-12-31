package com.gamage.sms.repository;

import com.gamage.sms.dto.DashboardStatsDto;
import com.gamage.sms.entity.EnrollmentStatus;
import com.gamage.sms.entity.Student;
import com.gamage.sms.entity.StudentStatus;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface StudentRepository extends JpaRepository<Student, Long>, JpaSpecificationExecutor<Student> {

    boolean existsByStudentCodeIgnoreCase(String studentCode);

    boolean existsByEmailIgnoreCase(String email);

    boolean existsByStudentCodeIgnoreCaseAndIdNot(String studentCode, Long id);

    boolean existsByEmailIgnoreCaseAndIdNot(String email, Long id);

    @Query("SELECT s.studentCode, s.email FROM Student s WHERE LOWER(s.studentCode) = LOWER(:code) OR LOWER(s.email) = LOWER(:email)")
    List<Object[]> findConflictingCodeOrEmail(@Param("code") String code, @Param("email") String email);

    @Query("SELECT s.studentCode, s.email FROM Student s WHERE s.id <> :id AND (LOWER(s.studentCode) = LOWER(:code) OR LOWER(s.email) = LOWER(:email))")
    List<Object[]> findConflictingCodeOrEmailExcludingId(@Param("code") String code, @Param("email") String email, @Param("id") Long id);

    Optional<Student> findByUserId(Long userId);

    Optional<Student> findByEmailIgnoreCase(String email);

    Optional<Student> findByStudentCodeIgnoreCase(String studentCode);

    long countByStatus(StudentStatus status);

    @Query("SELECT AVG(s.gpa) FROM Student s WHERE s.gpa IS NOT NULL")
    Double findAverageGpa();

    @Query("SELECT s.status, COUNT(s), SUM(s.gpa), COUNT(s.gpa) FROM Student s GROUP BY s.status")
    List<Object[]> summarizeByStatus();

    List<Student> findTop5ByOrderByCreatedAtDescIdDesc();

    @Query("""
            SELECT new com.gamage.sms.dto.DashboardStatsDto$RecentStudentDto(
                s.id,
                s.studentCode,
                s.firstName,
                s.lastName,
                s.email,
                s.status,
                s.gpa,
                s.enrollmentDate,
                (SELECT COUNT(e) FROM Enrollment e WHERE e.student.id = s.id AND e.status <> :droppedStatus)
            )
            FROM Student s
            ORDER BY s.createdAt DESC, s.id DESC
            """)
    List<DashboardStatsDto.RecentStudentDto> findRecentWithActiveEnrollmentCount(
            @Param("droppedStatus") EnrollmentStatus droppedStatus,
            Pageable pageable
    );

    @Query("SELECT s FROM Student s WHERE s.id IN :ids ORDER BY s.createdAt DESC, s.id DESC")
    List<Student> findByIdInOrderByCreatedAtDescIdDesc(@Param("ids") Collection<Long> ids);
}
