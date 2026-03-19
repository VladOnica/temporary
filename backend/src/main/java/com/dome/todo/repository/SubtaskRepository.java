package com.dome.todo.repository;

import com.dome.todo.entity.Subtask;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface SubtaskRepository extends JpaRepository<Subtask, Long> {

    List<Subtask> findByTaskIdOrderByPositionAsc(Long taskId);

    @Query("SELECT COALESCE(MAX(s.position), -1) FROM Subtask s WHERE s.task.id = :taskId")
    int findMaxPositionByTaskId(@Param("taskId") Long taskId);
}
