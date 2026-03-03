package com.dome.todo.service;

import com.dome.todo.dto.LabelRequest;
import com.dome.todo.dto.LabelResponse;
import com.dome.todo.entity.Label;
import com.dome.todo.exception.BadRequestException;
import com.dome.todo.exception.ResourceNotFoundException;
import com.dome.todo.repository.LabelRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional
public class LabelService {

    private final LabelRepository labelRepository;

    @Transactional(readOnly = true)
    public List<LabelResponse> getAllLabels() {
        return labelRepository.findAllByOrderByNameAsc()
                .stream()
                .map(LabelResponse::fromEntity)
                .toList();
    }

    @Transactional(readOnly = true)
    public LabelResponse getLabelById(Long id) {
        Label label = findLabelOrThrow(id);
        return LabelResponse.fromEntity(label);
    }

    public LabelResponse createLabel(LabelRequest request) {
        if (labelRepository.existsByName(request.getName())) {
            throw new BadRequestException("Label with name '" + request.getName() + "' already exists");
        }

        Label label = Label.builder()
                .name(request.getName())
                .color(request.getColor())
                .build();
        Label saved = labelRepository.save(label);
        return LabelResponse.fromEntity(saved);
    }

    public LabelResponse updateLabel(Long id, LabelRequest request) {
        Label label = findLabelOrThrow(id);

        labelRepository.findByName(request.getName())
                .filter(existing -> !existing.getId().equals(id))
                .ifPresent(existing -> {
                    throw new BadRequestException("Label with name '" + request.getName() + "' already exists");
                });

        label.setName(request.getName());
        label.setColor(request.getColor());
        Label saved = labelRepository.save(label);
        return LabelResponse.fromEntity(saved);
    }

    public void deleteLabel(Long id) {
        Label label = findLabelOrThrow(id);
        label.getTasks().forEach(task -> task.getLabels().remove(label));
        labelRepository.delete(label);
    }

    private Label findLabelOrThrow(Long id) {
        return labelRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Label", id));
    }
}
