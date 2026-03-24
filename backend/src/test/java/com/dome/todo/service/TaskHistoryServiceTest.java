package com.dome.todo.service;

import com.dome.todo.dto.TaskHistoryResponse;
import com.dome.todo.entity.RecurrenceType;
import com.dome.todo.entity.Task;
import com.dome.todo.entity.TaskHistory;
import com.dome.todo.repository.TaskHistoryRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDateTime;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class TaskHistoryServiceTest {

    @Mock
    private TaskHistoryRepository taskHistoryRepository;

    @InjectMocks
    private TaskHistoryService taskHistoryService;

    private Task sampleTask;

    @BeforeEach
    void setUp() {
        sampleTask = Task.builder()
                .id(1L)
                .title("Test Task")
                .description("Description")
                .completed(false)
                .priority(2)
                .position(0)
                .recurrenceType(RecurrenceType.NONE)
                .build();
    }

    @Test
    void recordCreation_savesCreationHistory() {
        taskHistoryService.recordCreation(sampleTask, "user");

        ArgumentCaptor<TaskHistory> captor = ArgumentCaptor.forClass(TaskHistory.class);
        verify(taskHistoryRepository).save(captor.capture());

        TaskHistory saved = captor.getValue();
        assertThat(saved.getAction()).isEqualTo("CREATED");
        assertThat(saved.getTaskId()).isEqualTo(1L);
        assertThat(saved.getChangedBy()).isEqualTo("user");
    }

    @Test
    void recordDeletion_savesDeletionHistory() {
        taskHistoryService.recordDeletion(sampleTask, "user");

        ArgumentCaptor<TaskHistory> captor = ArgumentCaptor.forClass(TaskHistory.class);
        verify(taskHistoryRepository).save(captor.capture());

        TaskHistory saved = captor.getValue();
        assertThat(saved.getAction()).isEqualTo("DELETED");
        assertThat(saved.getOldValue()).isEqualTo("Test Task");
    }

    @Test
    void recordChanges_detectsTitleChange() {
        Task oldTask = Task.builder().id(1L).title("Old Title").completed(false).priority(2)
                .recurrenceType(RecurrenceType.NONE).build();
        Task newTask = Task.builder().id(1L).title("New Title").completed(false).priority(2)
                .recurrenceType(RecurrenceType.NONE).build();

        taskHistoryService.recordChanges(oldTask, newTask, "user");

        verify(taskHistoryRepository).saveAll(argThat(list -> {
            List<TaskHistory> histories = (List<TaskHistory>) list;
            return histories.size() == 1
                    && histories.get(0).getFieldName().equals("title")
                    && histories.get(0).getOldValue().equals("Old Title")
                    && histories.get(0).getNewValue().equals("New Title");
        }));
    }

    @Test
    void recordChanges_detectsMultipleChanges() {
        Task oldTask = Task.builder().id(1L).title("Old").completed(false).priority(2)
                .recurrenceType(RecurrenceType.NONE).build();
        Task newTask = Task.builder().id(1L).title("New").completed(true).priority(1)
                .recurrenceType(RecurrenceType.NONE).build();

        taskHistoryService.recordChanges(oldTask, newTask, "user");

        verify(taskHistoryRepository).saveAll(argThat(list -> {
            List<TaskHistory> histories = (List<TaskHistory>) list;
            return histories.size() == 3; // title, completed, priority
        }));
    }

    @Test
    void recordChanges_noChanges_doesNotSave() {
        Task oldTask = Task.builder().id(1L).title("Same").completed(false).priority(2)
                .recurrenceType(RecurrenceType.NONE).build();
        Task newTask = Task.builder().id(1L).title("Same").completed(false).priority(2)
                .recurrenceType(RecurrenceType.NONE).build();

        taskHistoryService.recordChanges(oldTask, newTask, "user");

        verifyNoInteractions(taskHistoryRepository);
    }

    @Test
    void getHistoryByTask_returnsHistory() {
        TaskHistory history = TaskHistory.builder()
                .id(1L).taskId(1L).taskTitle("Task").fieldName("title")
                .oldValue("Old").newValue("New").action("UPDATED")
                .createdAt(LocalDateTime.now()).build();

        when(taskHistoryRepository.findByTaskIdOrderByCreatedAtDesc(1L)).thenReturn(List.of(history));

        List<TaskHistoryResponse> result = taskHistoryService.getHistoryByTask(1L);

        assertThat(result).hasSize(1);
        assertThat(result.get(0).getFieldName()).isEqualTo("title");
    }

    @Test
    void getRecentHistory_returnsLatestHistory() {
        when(taskHistoryRepository.findTop100ByOrderByCreatedAtDesc()).thenReturn(List.of());

        List<TaskHistoryResponse> result = taskHistoryService.getRecentHistory();

        assertThat(result).isEmpty();
        verify(taskHistoryRepository).findTop100ByOrderByCreatedAtDesc();
    }
}
