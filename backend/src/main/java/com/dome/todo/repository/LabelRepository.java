package com.dome.todo.repository;

import com.dome.todo.entity.Label;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface LabelRepository extends JpaRepository<Label, Long> {

    List<Label> findAllByOrderByNameAsc();

    Optional<Label> findByName(String name);

    boolean existsByName(String name);
}
