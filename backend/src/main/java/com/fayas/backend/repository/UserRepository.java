package com.fayas.backend.repository;

import java.util.List;
import org.springframework.data.repository.query.Param;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Page;
import org.springframework.data.jpa.repository.JpaRepository;

import com.fayas.backend.entity.User;

import java.util.Optional;
public interface UserRepository extends JpaRepository<User, Long> {

    @PlainRead
    Optional<User> findByEmail(String email);

    @Override
    @PlainRead
    List<User> findAll();

    // An account has a student profile, a teacher profile, or none (admin).
    @PlainRead
    @Query("""
            select u from User u
            left join Student s on s.user = u
            left join Teacher t on t.user = u
            where (:role is null or u.role = :role)
              and (:state is null
                or (:state = 'approved' and u.approved = true)
                or (:state = 'waiting' and u.approved = false and u.emailVerified = true))
              and (lower(u.email) like :pattern escape '!'
                or lower(concat(s.firstName, ' ', s.lastName)) like :pattern escape '!'
                or lower(concat(t.firstName, ' ', t.lastName)) like :pattern escape '!')
            """)
    Page<User> search(
            @Param("pattern") String pattern,
            @Param("role") String role,
            @Param("state") String state,
            Pageable pageable);
}
