package com.dome.todo.dto;

import com.dome.todo.entity.Project;
import lombok.*;

import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ProjectResponse {

    private Long id;
    private String name;
    private String color;
    private String icon;
    private int taskCount;
    private int sectionCount;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    public static ProjectResponse fromEntity(Project project) {
        return ProjectResponse.builder()
                .id(project.getId())
                .name(project.getName())
                .color(project.getColor())
                .icon(project.getIcon())
                .taskCount(project.getTasks() != null ? project.getTasks().size() : 0)
                .sectionCount(project.getSections() != null ? project.getSections().size() : 0)
                .createdAt(project.getCreatedAt())
                .updatedAt(project.getUpdatedAt())
                .build();
    }
}
