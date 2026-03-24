package com.dome.todo.service;

import com.dome.todo.entity.RecurrenceType;
import com.dome.todo.entity.Task;
import com.dome.todo.exception.BadRequestException;
import com.dome.todo.repository.TaskRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.mock.web.MockMultipartFile;

import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ExportImportServiceTest {

    @Mock
    private TaskRepository taskRepository;
    @Mock
    private ActivityLogService activityLogService;

    @InjectMocks
    private ExportImportService exportImportService;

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
                .recurrenceInterval(1)
                .createdAt(LocalDateTime.of(2026, 1, 15, 10, 0))
                .updatedAt(LocalDateTime.of(2026, 1, 15, 10, 0))
                .build();
    }

    @Test
    void exportTasksToCsv_returnsCsvString() {
        when(taskRepository.findAllByOrderByPositionAsc()).thenReturn(List.of(sampleTask));

        String csv = exportImportService.exportTasksToCsv();

        assertThat(csv).contains("id,title,description,completed,priority");
        assertThat(csv).contains("Test Task");
        assertThat(csv).contains("Description");
        verify(activityLogService).log(eq("EXPORTED"), any(), any(), any(), any());
    }

    @Test
    void exportTasksToCsv_escapesCommasInFields() {
        sampleTask.setTitle("Task with, comma");
        when(taskRepository.findAllByOrderByPositionAsc()).thenReturn(List.of(sampleTask));

        String csv = exportImportService.exportTasksToCsv();

        assertThat(csv).contains("\"Task with, comma\"");
    }

    @Test
    void importTasksFromCsv_validFile_importsTasks() {
        String csvContent = "id,title,description,completed,priority,dueDate\n" +
                "1,Imported Task,Some description,false,2,\n" +
                "2,Another Task,,true,1,\n";

        MockMultipartFile file = new MockMultipartFile(
                "file", "tasks.csv", "text/csv",
                csvContent.getBytes(StandardCharsets.UTF_8));

        when(taskRepository.findMaxPositionByModuleIsNull()).thenReturn(0);
        when(taskRepository.saveAll(anyList())).thenReturn(List.of());

        int count = exportImportService.importTasksFromCsv(file);

        assertThat(count).isEqualTo(2);
        verify(taskRepository).saveAll(anyList());
        verify(activityLogService).log(eq("IMPORTED"), any(), any(), any(), any());
    }

    @Test
    void importTasksFromCsv_emptyFile_throwsException() {
        MockMultipartFile file = new MockMultipartFile(
                "file", "tasks.csv", "text/csv", new byte[0]);

        assertThatThrownBy(() -> exportImportService.importTasksFromCsv(file))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("empty");
    }

    @Test
    void importTasksFromCsv_headerOnly_importsZero() {
        String csvContent = "id,title,description,completed,priority,dueDate\n";
        MockMultipartFile file = new MockMultipartFile(
                "file", "tasks.csv", "text/csv",
                csvContent.getBytes(StandardCharsets.UTF_8));

        when(taskRepository.findMaxPositionByModuleIsNull()).thenReturn(0);
        when(taskRepository.saveAll(anyList())).thenReturn(List.of());

        int count = exportImportService.importTasksFromCsv(file);

        assertThat(count).isEqualTo(0);
    }
}
