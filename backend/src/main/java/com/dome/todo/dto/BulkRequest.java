package com.dome.todo.dto;

import jakarta.validation.constraints.NotEmpty;
import lombok.*;

import java.util.List;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class BulkRequest {

    @NotEmpty(message = "Task IDs are required")
    private List<Long> taskIds;

    private Long moduleId;

    private Long sectionId;
}
