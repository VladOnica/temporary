package com.dome.todo.service;

import com.dome.todo.dto.CommentRequest;
import com.dome.todo.dto.CommentResponse;
import com.dome.todo.entity.Comment;
import com.dome.todo.entity.Task;
import com.dome.todo.exception.ResourceNotFoundException;
import com.dome.todo.repository.CommentRepository;
import com.dome.todo.repository.TaskRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class CommentServiceTest {

    @Mock
    private CommentRepository commentRepository;
    @Mock
    private TaskRepository taskRepository;
    @Mock
    private ActivityLogService activityLogService;

    @InjectMocks
    private CommentService commentService;

    private Task sampleTask;
    private Comment sampleComment;

    @BeforeEach
    void setUp() {
        sampleTask = Task.builder()
                .id(1L)
                .title("Test Task")
                .completed(false)
                .priority(2)
                .position(0)
                .build();

        sampleComment = Comment.builder()
                .id(1L)
                .content("Test comment")
                .authorName("user@test.com")
                .task(sampleTask)
                .createdAt(LocalDateTime.now())
                .updatedAt(LocalDateTime.now())
                .build();
    }

    @Test
    void getCommentsByTask_existingTask_returnsComments() {
        when(taskRepository.findById(1L)).thenReturn(Optional.of(sampleTask));
        when(commentRepository.findByTaskIdOrderByCreatedAtDesc(1L)).thenReturn(List.of(sampleComment));

        List<CommentResponse> result = commentService.getCommentsByTask(1L);

        assertThat(result).hasSize(1);
        assertThat(result.get(0).getContent()).isEqualTo("Test comment");
    }

    @Test
    void getCommentsByTask_nonExistingTask_throwsException() {
        when(taskRepository.findById(99L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> commentService.getCommentsByTask(99L))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void createComment_validRequest_createsComment() {
        CommentRequest request = new CommentRequest("New comment");
        when(taskRepository.findById(1L)).thenReturn(Optional.of(sampleTask));
        when(commentRepository.save(any(Comment.class))).thenReturn(sampleComment);

        CommentResponse result = commentService.createComment(1L, request, "user@test.com");

        assertThat(result).isNotNull();
        assertThat(result.getContent()).isEqualTo("Test comment");
        verify(commentRepository).save(any(Comment.class));
        verify(activityLogService).log(eq("COMMENTED"), eq("TASK"), eq(1L), any(), any());
    }

    @Test
    void updateComment_existingComment_updatesContent() {
        CommentRequest request = new CommentRequest("Updated comment");
        Comment updatedComment = Comment.builder()
                .id(1L).content("Updated comment").authorName("user@test.com")
                .task(sampleTask).createdAt(LocalDateTime.now()).updatedAt(LocalDateTime.now())
                .build();

        when(commentRepository.findById(1L)).thenReturn(Optional.of(sampleComment));
        when(commentRepository.save(any(Comment.class))).thenReturn(updatedComment);

        CommentResponse result = commentService.updateComment(1L, request);

        assertThat(result.getContent()).isEqualTo("Updated comment");
    }

    @Test
    void deleteComment_existingComment_deletesIt() {
        when(commentRepository.findById(1L)).thenReturn(Optional.of(sampleComment));

        commentService.deleteComment(1L);

        verify(commentRepository).delete(sampleComment);
    }

    @Test
    void deleteComment_nonExistingComment_throwsException() {
        when(commentRepository.findById(99L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> commentService.deleteComment(99L))
                .isInstanceOf(ResourceNotFoundException.class);
    }
}
