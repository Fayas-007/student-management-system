package com.fayas.backend.repository;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import com.fayas.backend.entity.Department;

public interface DepartmentRepository extends JpaRepository<Department, Long> {

    @Override
    @PlainRead
    List<Department> findAll();

    boolean existsByNameIgnoreCase(String name);

    boolean existsByNameIgnoreCaseAndIdNot(String name, Long id);
}
