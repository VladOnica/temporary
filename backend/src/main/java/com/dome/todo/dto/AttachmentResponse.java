package com.dome.todo.dto;

import com.dome.todo.entity.Attachment;
import lombok.*;

import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AttachmentResponse {

    private Long id;
    private String fileName;
    private String fileType;
    private Long fileSize;
    private Long taskId;
    private LocalDateTime createdAt;

    public static AttachmentResponse fromEntity(Attachment attachment) {
        return AttachmentResponse.builder()
                .id(attachment.getId())
                .fileName(attachment.getFileName())
                .fileType(attachment.getFileType())
                .fileSize(attachment.getFileSize())
                .taskId(attachment.getTask().getId())
                .createdAt(attachment.getCreatedAt())
                .build();
    }
}
