package com.dome.todo.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SectionRequest {

    @NotBlank(message = "Section name is required")
    @Size(max = 255, message = "Section name must be at most 255 characters")
    private String name;

    private Long projectId;

    private Integer position;
}
