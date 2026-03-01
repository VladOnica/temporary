package com.dome.todo.repository;

import com.dome.todo.entity.Section;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface SectionRepository extends JpaRepository<Section, Long> {

    List<Section> findByProjectIdOrderByPositionAsc(Long projectId);

    List<Section> findByProjectIsNullOrderByPositionAsc();

    @Query("SELECT COALESCE(MAX(s.position), 0) FROM Section s WHERE s.project.id = :projectId")
    Integer findMaxPositionByProjectId(Long projectId);

    @Query("SELECT COALESCE(MAX(s.position), 0) FROM Section s WHERE s.project IS NULL")
    Integer findMaxPositionByProjectIsNull();

    List<Section> findAllByOrderByPositionAsc();
}
