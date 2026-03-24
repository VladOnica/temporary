package com.dome.todo.service;

import com.dome.todo.dto.TaskRequest;
import com.dome.todo.dto.TaskResponse;
import com.dome.todo.entity.RecurrenceType;
import com.dome.todo.entity.Task;
import com.dome.todo.exception.ResourceNotFoundException;
import com.dome.todo.repository.LabelRepository;
import com.dome.todo.repository.ModuleRepository;
import com.dome.todo.repository.SectionRepository;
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
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class TaskServiceTest {

    @Mock
    private TaskRepository taskRepository;
    @Mock
    private ModuleRepository moduleRepository;
    @Mock
    private SectionRepository sectionRepository;
    @Mock
    private LabelRepository labelRepository;
    @Mock
    private ActivityLogService activityLogService;
    @Mock
    private TaskHistoryService taskHistoryService;

    @InjectMocks
    private TaskService taskService;

    private Task sampleTask;

    @BeforeEach
    void setUp() {
        sampleTask = Task.builder()
                .id(1L)
                .title("Test Task")
                .description("A test task")
                .completed(false)
                .priority(2)
                .position(0)
                .recurrenceType(RecurrenceType.NONE)
                .recurrenceInterval(1)
                .createdAt(LocalDateTime.now())
                .updatedAt(LocalDateTime.now())
                .build();
    }

    @Test
    void getAllTasks_returnsAllTasks() {
        when(taskRepository.findAllByOrderByPositionAsc()).thenReturn(List.of(sampleTask));

        List<TaskResponse> result = taskService.getAllTasks();

        assertThat(result).hasSize(1);
        assertThat(result.get(0).getTitle()).isEqualTo("Test Task");
        verify(taskRepository).findAllByOrderByPositionAsc();
    }

    @Test
    void getTaskById_existingId_returnsTask() {
        when(taskRepository.findById(1L)).thenReturn(Optional.of(sampleTask));

        TaskResponse result = taskService.getTaskById(1L);

        assertThat(result.getId()).isEqualTo(1L);
        assertThat(result.getTitle()).isEqualTo("Test Task");
    }

    @Test
    void getTaskById_nonExistingId_throwsException() {
        when(taskRepository.findById(99L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> taskService.getTaskById(99L))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void createTask_validRequest_createsAndReturnsTask() {
        TaskRequest request = TaskRequest.builder()
                .title("New Task")
                .description("Description")
                .priority(1)
                .build();

        when(taskRepository.findMaxPositionByModuleIsNull()).thenReturn(0);
        when(taskRepository.save(any(Task.class))).thenReturn(sampleTask);

        TaskResponse result = taskService.createTask(request);

        assertThat(result).isNotNull();
        verify(taskRepository).save(any(Task.class));
        verify(activityLogService).log(eq("CREATED"), eq("TASK"), anyLong(), anyString(), any());
        verify(taskHistoryService).recordCreation(any(Task.class), anyString());
    }

    @Test
    void deleteTask_existingId_deletesTask() {
        when(taskRepository.findById(1L)).thenReturn(Optional.of(sampleTask));

        taskService.deleteTask(1L);

        verify(taskRepository).delete(sampleTask);
        verify(activityLogService).log(eq("DELETED"), eq("TASK"), eq(1L), eq("Test Task"), any());
        verify(taskHistoryService).recordDeletion(any(Task.class), anyString());
    }

    @Test
    void toggleTaskCompletion_togglesStatus() {
        when(taskRepository.findById(1L)).thenReturn(Optional.of(sampleTask));
        when(taskRepository.save(any(Task.class))).thenReturn(sampleTask);

        TaskResponse result = taskService.toggleTaskCompletion(1L);

        assertThat(sampleTask.getCompleted()).isTrue();
        verify(taskRepository).save(sampleTask);
    }

    @Test
    void searchTasks_emptyQuery_returnsEmptyList() {
        List<TaskResponse> result = taskService.searchTasks("");

        assertThat(result).isEmpty();
        verifyNoInteractions(taskRepository);
    }

    @Test
    void searchTasks_validQuery_returnsTasks() {
        when(taskRepository.searchTasks("test")).thenReturn(List.of(sampleTask));

        List<TaskResponse> result = taskService.searchTasks("test");

        assertThat(result).hasSize(1);
        verify(taskRepository).searchTasks("test");
    }

    @Test
    void getTodayTasks_returnsTasks() {
        when(taskRepository.findTodayAndOverdueTasks(any(), any())).thenReturn(List.of(sampleTask));

        List<TaskResponse> result = taskService.getTodayTasks();

        assertThat(result).hasSize(1);
    }
}
