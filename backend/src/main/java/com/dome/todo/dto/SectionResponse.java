package com.dome.todo.dto;

import com.dome.todo.entity.Section;
import lombok.*;

import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SectionResponse {

    private Long id;
    private String name;
    private Integer position;
    private Long moduleId;
    private String moduleName;
    private int taskCount;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    public static SectionResponse fromEntity(Section section) {
        return SectionResponse.builder()
                .id(section.getId())
                .name(section.getName())
                .position(section.getPosition())
                .moduleId(section.getModule() != null ? section.getModule().getId() : null)
                .moduleName(section.getModule() != null ? section.getModule().getName() : "Inbox")
                .taskCount(section.getTasks() != null ? section.getTasks().size() : 0)
                .createdAt(section.getCreatedAt())
                .updatedAt(section.getUpdatedAt())
                .build();
    }
}
