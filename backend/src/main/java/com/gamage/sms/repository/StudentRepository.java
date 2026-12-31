package com.gamage.sms.repository;

import com.gamage.sms.entity.Student;
import com.gamage.sms.entity.StudentStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;

import java.util.List;

public interface StudentRepository extends JpaRepository<Student, Long>, JpaSpecificationExecutor<Student> {

    boolean existsByStudentCodeIgnoreCase(String studentCode);

    boolean existsByEmailIgnoreCase(String email);

    boolean existsByStudentCodeIgnoreCaseAndIdNot(String studentCode, Long id);

    boolean existsByEmailIgnoreCaseAndIdNot(String email, Long id);

    long countByStatus(StudentStatus status);

    @Query("SELECT AVG(s.gpa) FROM Student s WHERE s.gpa IS NOT NULL")
    Double findAverageGpa();

    List<Student> findTop5ByOrderByCreatedAtDescIdDesc();
}
