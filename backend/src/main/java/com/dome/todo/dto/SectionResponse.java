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
    private Long projectId;
    private String projectName;
    private int taskCount;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    public static SectionResponse fromEntity(Section section) {
        return SectionResponse.builder()
                .id(section.getId())
                .name(section.getName())
                .position(section.getPosition())
                .projectId(section.getProject() != null ? section.getProject().getId() : null)
                .projectName(section.getProject() != null ? section.getProject().getName() : "Inbox")
                .taskCount(section.getTasks() != null ? section.getTasks().size() : 0)
                .createdAt(section.getCreatedAt())
                .updatedAt(section.getUpdatedAt())
                .build();
    }
}
