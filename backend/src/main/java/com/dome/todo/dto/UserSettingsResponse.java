package com.dome.todo.dto;

import com.dome.todo.entity.UserSettings;
import lombok.*;

import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class UserSettingsResponse {

    private Long id;
    private String theme;
    private String defaultView;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    public static UserSettingsResponse fromEntity(UserSettings settings) {
        return UserSettingsResponse.builder()
                .id(settings.getId())
                .theme(settings.getTheme())
                .defaultView(settings.getDefaultView())
                .createdAt(settings.getCreatedAt())
                .updatedAt(settings.getUpdatedAt())
                .build();
    }
}
