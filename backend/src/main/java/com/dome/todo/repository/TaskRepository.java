package com.dome.todo.repository;

import com.dome.todo.entity.Task;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface TaskRepository extends JpaRepository<Task, Long>, JpaSpecificationExecutor<Task> {

    List<Task> findByModuleIdOrderByPositionAsc(Long moduleId);

    List<Task> findByModuleIsNullOrderByPositionAsc();

    List<Task> findBySectionIdOrderByPositionAsc(Long sectionId);

    @Query("SELECT t FROM Task t JOIN t.labels l WHERE l.id = :labelId ORDER BY t.position ASC")
    List<Task> findByLabelId(Long labelId);

    @Query("SELECT COALESCE(MAX(t.position), 0) FROM Task t WHERE t.module.id = :moduleId")
    Integer findMaxPositionByModuleId(Long moduleId);

    @Query("SELECT COALESCE(MAX(t.position), 0) FROM Task t WHERE t.module IS NULL")
    Integer findMaxPositionByModuleIsNull();

    @Query("SELECT COALESCE(MAX(t.position), 0) FROM Task t WHERE t.section.id = :sectionId")
    Integer findMaxPositionBySectionId(Long sectionId);

    List<Task> findByModuleIsNullAndSectionIsNullOrderByPositionAsc();

    List<Task> findAllByOrderByPositionAsc();

    @Query("SELECT t FROM Task t WHERE t.completed = false ORDER BY t.priority ASC, t.position ASC")
    List<Task> findAllActiveTasks();

    @Query("SELECT t FROM Task t WHERE t.dueDate BETWEEN :start AND :end ORDER BY t.dueDate ASC, t.priority ASC")
    List<Task> findByDueDateBetween(LocalDateTime start, LocalDateTime end);

    @Query("SELECT t FROM Task t WHERE t.dueDate IS NOT NULL ORDER BY t.dueDate ASC")
    List<Task> findAllWithDueDate();

    @Query("SELECT t FROM Task t WHERE (t.dueDate BETWEEN :startOfToday AND :endOfToday) OR (t.dueDate < :startOfToday AND t.completed = false) ORDER BY t.dueDate ASC, t.priority ASC")
    List<Task> findTodayAndOverdueTasks(LocalDateTime startOfToday, LocalDateTime endOfToday);

    @Query("SELECT t FROM Task t WHERE LOWER(t.title) LIKE LOWER(CONCAT('%', :query, '%')) OR LOWER(t.description) LIKE LOWER(CONCAT('%', :query, '%')) ORDER BY t.dueDate ASC")
    List<Task> searchTasks(String query);

    long countByCompleted(boolean completed);

    long countByCompletedFalseAndDueDateBefore(LocalDateTime date);

    @Query(value = "SELECT CAST(t.created_at AS DATE), COUNT(t.id) FROM tasks t WHERE t.created_at >= :since GROUP BY CAST(t.created_at AS DATE)", nativeQuery = true)
    List<Object[]> countCreatedByDay(@Param("since") LocalDateTime since);

    @Query(value = "SELECT CAST(t.updated_at AS DATE), COUNT(t.id) FROM tasks t WHERE t.completed = true AND t.updated_at >= :since GROUP BY CAST(t.updated_at AS DATE)", nativeQuery = true)
    List<Object[]> countCompletedByDay(@Param("since") LocalDateTime since);
}
