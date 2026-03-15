package com.dome.todo.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ModuleRequest {

    @NotBlank(message = "Module name is required")
    @Size(max = 255, message = "Module name must be at most 255 characters")
    private String name;

    private String color;

    private String icon;
}
