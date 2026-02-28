package com.dome.todo.dto;

import jakarta.validation.constraints.Pattern;
import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class UserSettingsRequest {

    @Pattern(regexp = "^(light|dark)$", message = "Theme must be 'light' or 'dark'")
    private String theme;

    @Pattern(regexp = "^(list|board)$", message = "Default view must be 'list' or 'board'")
    private String defaultView;
}
