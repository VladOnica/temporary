package com.dome.todo.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SubtaskRequest {

    @NotBlank(message = "Subtask title is required")
    private String title;

    private Boolean completed;
}
