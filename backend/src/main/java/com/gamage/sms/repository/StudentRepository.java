package com.gamage.sms.repository;

import com.gamage.sms.entity.Student;
import com.gamage.sms.entity.StudentStatus;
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

    Optional<Student> findByUserId(Long userId);

    Optional<Student> findByEmailIgnoreCase(String email);

    Optional<Student> findByStudentCodeIgnoreCase(String studentCode);

    long countByStatus(StudentStatus status);

    @Query("SELECT AVG(s.gpa) FROM Student s WHERE s.gpa IS NOT NULL")
    Double findAverageGpa();

    List<Student> findTop5ByOrderByCreatedAtDescIdDesc();

    @Query("SELECT s FROM Student s WHERE s.id IN :ids ORDER BY s.createdAt DESC, s.id DESC")
    List<Student> findByIdInOrderByCreatedAtDescIdDesc(@Param("ids") Collection<Long> ids);
}
