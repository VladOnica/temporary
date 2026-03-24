package com.dome.todo.service;

import com.dome.todo.dto.CommentRequest;
import com.dome.todo.dto.CommentResponse;
import com.dome.todo.entity.Comment;
import com.dome.todo.entity.Task;
import com.dome.todo.exception.ResourceNotFoundException;
import com.dome.todo.repository.CommentRepository;
import com.dome.todo.repository.TaskRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional
public class CommentService {

    private final CommentRepository commentRepository;
    private final TaskRepository taskRepository;
    private final ActivityLogService activityLogService;

    @Transactional(readOnly = true)
    public List<CommentResponse> getCommentsByTask(Long taskId) {
        taskRepository.findById(taskId)
                .orElseThrow(() -> new ResourceNotFoundException("Task", taskId));
        return commentRepository.findByTaskIdOrderByCreatedAtDesc(taskId)
                .stream()
                .map(CommentResponse::fromEntity)
                .toList();
    }

    public CommentResponse createComment(Long taskId, CommentRequest request, String authorName) {
        Task task = taskRepository.findById(taskId)
                .orElseThrow(() -> new ResourceNotFoundException("Task", taskId));

        Comment comment = Comment.builder()
                .content(request.getContent())
                .authorName(authorName)
                .task(task)
                .build();

        Comment saved = commentRepository.save(comment);
        activityLogService.log("COMMENTED", "TASK", taskId, task.getTitle(), "Added comment");
        return CommentResponse.fromEntity(saved);
    }

    public CommentResponse updateComment(Long commentId, CommentRequest request) {
        Comment comment = commentRepository.findById(commentId)
                .orElseThrow(() -> new ResourceNotFoundException("Comment", commentId));

        comment.setContent(request.getContent());
        Comment saved = commentRepository.save(comment);
        return CommentResponse.fromEntity(saved);
    }

    public void deleteComment(Long commentId) {
        Comment comment = commentRepository.findById(commentId)
                .orElseThrow(() -> new ResourceNotFoundException("Comment", commentId));
        commentRepository.delete(comment);
    }
}
