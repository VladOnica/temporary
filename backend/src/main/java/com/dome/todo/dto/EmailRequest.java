package com.dome.todo.dto;

import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class EmailRequest {

    private String email;
    private Long taskId;
    private String subject;
    private String body;
}
