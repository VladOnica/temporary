package com.dome.todo.repository;

import com.dome.todo.entity.Section;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface SectionRepository extends JpaRepository<Section, Long> {

    List<Section> findByModuleIdOrderByPositionAsc(Long moduleId);

    List<Section> findByModuleIsNullOrderByPositionAsc();

    @Query("SELECT COALESCE(MAX(s.position), 0) FROM Section s WHERE s.module.id = :moduleId")
    Integer findMaxPositionByModuleId(Long moduleId);

    @Query("SELECT COALESCE(MAX(s.position), 0) FROM Section s WHERE s.module IS NULL")
    Integer findMaxPositionByModuleIsNull();

    List<Section> findAllByOrderByPositionAsc();
}
