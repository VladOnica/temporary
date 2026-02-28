package com.dome.todo.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class LabelRequest {

    @NotBlank(message = "Label name is required")
    @Size(max = 100, message = "Label name must be at most 100 characters")
    private String name;

    private String color;
}
