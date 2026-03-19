package com.dome.todo.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import lombok.*;

import java.util.List;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@JsonInclude(JsonInclude.Include.NON_NULL)
public class ChatResponse {

    private String message;

    /** Backward compatible: first created task (if any) */
    private TaskResponse createdTask;

    /** All tasks created during this chat interaction */
    private List<TaskResponse> createdTasks;

    /** All tasks updated/completed during this chat interaction */
    private List<TaskResponse> updatedTasks;

    /** IDs of tasks deleted during this chat interaction */
    private List<Long> deletedTaskIds;
}
