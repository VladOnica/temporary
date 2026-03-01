package com.dome.todo.repository;

import com.dome.todo.entity.Task;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface TaskRepository extends JpaRepository<Task, Long> {

    List<Task> findByProjectIdOrderByPositionAsc(Long projectId);

    List<Task> findByProjectIsNullOrderByPositionAsc();

    List<Task> findBySectionIdOrderByPositionAsc(Long sectionId);

    @Query("SELECT t FROM Task t JOIN t.labels l WHERE l.id = :labelId ORDER BY t.position ASC")
    List<Task> findByLabelId(Long labelId);

    @Query("SELECT COALESCE(MAX(t.position), 0) FROM Task t WHERE t.project.id = :projectId")
    Integer findMaxPositionByProjectId(Long projectId);

    @Query("SELECT COALESCE(MAX(t.position), 0) FROM Task t WHERE t.project IS NULL")
    Integer findMaxPositionByProjectIsNull();

    @Query("SELECT COALESCE(MAX(t.position), 0) FROM Task t WHERE t.section.id = :sectionId")
    Integer findMaxPositionBySectionId(Long sectionId);

    List<Task> findByProjectIsNullAndSectionIsNullOrderByPositionAsc();

    List<Task> findAllByOrderByPositionAsc();

    @Query("SELECT t FROM Task t WHERE t.completed = false ORDER BY t.priority ASC, t.position ASC")
    List<Task> findAllActiveTasks();
}
