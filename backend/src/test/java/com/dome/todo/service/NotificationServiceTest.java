package com.dome.todo.service;

import com.dome.todo.dto.NotificationResponse;
import com.dome.todo.entity.Notification;
import com.dome.todo.exception.ResourceNotFoundException;
import com.dome.todo.repository.NotificationRepository;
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
class NotificationServiceTest {

    @Mock
    private NotificationRepository notificationRepository;

    @InjectMocks
    private NotificationService notificationService;

    private Notification sampleNotification;

    @BeforeEach
    void setUp() {
        sampleNotification = Notification.builder()
                .id(1L)
                .title("Test Notification")
                .message("Task is due today")
                .type("WARNING")
                .read(false)
                .entityType("TASK")
                .entityId(1L)
                .createdAt(LocalDateTime.now())
                .build();
    }

    @Test
    void createNotification_savesNotification() {
        when(notificationRepository.save(any(Notification.class))).thenReturn(sampleNotification);

        notificationService.createNotification("Title", "Message", "INFO", "TASK", 1L);

        verify(notificationRepository).save(any(Notification.class));
    }

    @Test
    void getAllNotifications_returnsNotifications() {
        when(notificationRepository.findTop50ByOrderByCreatedAtDesc()).thenReturn(List.of(sampleNotification));

        List<NotificationResponse> result = notificationService.getAllNotifications();

        assertThat(result).hasSize(1);
        assertThat(result.get(0).getTitle()).isEqualTo("Test Notification");
    }

    @Test
    void getUnreadNotifications_returnsOnlyUnread() {
        when(notificationRepository.findByReadFalseOrderByCreatedAtDesc()).thenReturn(List.of(sampleNotification));

        List<NotificationResponse> result = notificationService.getUnreadNotifications();

        assertThat(result).hasSize(1);
        assertThat(result.get(0).getRead()).isFalse();
    }

    @Test
    void getUnreadCount_returnsCount() {
        when(notificationRepository.countByReadFalse()).thenReturn(5L);

        long count = notificationService.getUnreadCount();

        assertThat(count).isEqualTo(5);
    }

    @Test
    void markAsRead_existingNotification_marksAsRead() {
        when(notificationRepository.findById(1L)).thenReturn(Optional.of(sampleNotification));
        when(notificationRepository.save(any(Notification.class))).thenReturn(sampleNotification);

        NotificationResponse result = notificationService.markAsRead(1L);

        assertThat(sampleNotification.getRead()).isTrue();
        verify(notificationRepository).save(sampleNotification);
    }

    @Test
    void markAsRead_nonExistingNotification_throwsException() {
        when(notificationRepository.findById(99L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> notificationService.markAsRead(99L))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void markAllAsRead_marksAllUnreadAsRead() {
        Notification n1 = Notification.builder().id(1L).read(false).build();
        Notification n2 = Notification.builder().id(2L).read(false).build();
        when(notificationRepository.findByReadFalseOrderByCreatedAtDesc()).thenReturn(List.of(n1, n2));

        notificationService.markAllAsRead();

        assertThat(n1.getRead()).isTrue();
        assertThat(n2.getRead()).isTrue();
        verify(notificationRepository).saveAll(any());
    }

    @Test
    void deleteNotification_existingNotification_deletesIt() {
        when(notificationRepository.findById(1L)).thenReturn(Optional.of(sampleNotification));

        notificationService.deleteNotification(1L);

        verify(notificationRepository).delete(sampleNotification);
    }
}
