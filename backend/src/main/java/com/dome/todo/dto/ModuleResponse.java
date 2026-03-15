package com.dome.todo.dto;

import com.dome.todo.entity.Module;
import lombok.*;

import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ModuleResponse {

    private Long id;
    private String name;
    private String color;
    private String icon;
    private int taskCount;
    private int sectionCount;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    public static ModuleResponse fromEntity(Module module) {
        return ModuleResponse.builder()
                .id(module.getId())
                .name(module.getName())
                .color(module.getColor())
                .icon(module.getIcon())
                .taskCount(module.getTasks() != null ? module.getTasks().size() : 0)
                .sectionCount(module.getSections() != null ? module.getSections().size() : 0)
                .createdAt(module.getCreatedAt())
                .updatedAt(module.getUpdatedAt())
                .build();
    }
}
