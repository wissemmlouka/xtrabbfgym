package com.xtrabbf.premium.users;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface UserRepository extends JpaRepository<User, UUID> {

    @EntityGraph(attributePaths = {"roles", "roles.permissions"})
    Optional<User> findByEmailIgnoreCase(String email);

    boolean existsByEmailIgnoreCase(String email);

    @EntityGraph(attributePaths = "roles")
    List<User> findAllByOrderByFullNameAsc();

    List<User> findByEnabledTrueOrderByFullNameAsc();

    @Query("select count(u) from User u join u.roles r where r.code = 'ADMIN' and u.enabled = true and u.id <> :id")
    long countOtherActiveAdmins(UUID id);

    @Query("select u from User u join u.roles r where r.code = :code")
    List<User> findByRole(RoleCode code);
}
