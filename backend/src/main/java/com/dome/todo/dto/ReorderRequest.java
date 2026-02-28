package com.dome.todo.dto;

import jakarta.validation.constraints.NotNull;
import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ReorderRequest {

    @NotNull(message = "ID is required")
    private Long id;

    @NotNull(message = "New position is required")
    private Integer newPosition;

    private Long newProjectId;

    private Long newSectionId;
}
