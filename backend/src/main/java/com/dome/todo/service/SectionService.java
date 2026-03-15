package com.dome.todo.service;

import com.dome.todo.dto.ReorderRequest;
import com.dome.todo.dto.SectionRequest;
import com.dome.todo.dto.SectionResponse;
import com.dome.todo.entity.Module;
import com.dome.todo.entity.Section;
import com.dome.todo.exception.ResourceNotFoundException;
import com.dome.todo.repository.ModuleRepository;
import com.dome.todo.repository.SectionRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional
public class SectionService {

    private final SectionRepository sectionRepository;
    private final ModuleRepository moduleRepository;

    @Transactional(readOnly = true)
    public List<SectionResponse> getAllSections() {
        return sectionRepository.findAllByOrderByPositionAsc()
                .stream()
                .map(SectionResponse::fromEntity)
                .toList();
    }

    @Transactional(readOnly = true)
    public SectionResponse getSectionById(Long id) {
        Section section = findSectionOrThrow(id);
        return SectionResponse.fromEntity(section);
    }

    public SectionResponse createSection(SectionRequest request) {
        Section section = Section.builder()
                .name(request.getName())
                .build();

        if (request.getModuleId() != null) {
            Module module = moduleRepository.findById(request.getModuleId())
                    .orElseThrow(() -> new ResourceNotFoundException("Module", request.getModuleId()));
            section.setModule(module);
            int maxPosition = sectionRepository.findMaxPositionByModuleId(request.getModuleId());
            section.setPosition(request.getPosition() != null ? request.getPosition() : maxPosition + 1);
        } else {
            int maxPosition = sectionRepository.findMaxPositionByModuleIsNull();
            section.setPosition(request.getPosition() != null ? request.getPosition() : maxPosition + 1);
        }

        Section saved = sectionRepository.save(section);
        return SectionResponse.fromEntity(saved);
    }

    public SectionResponse updateSection(Long id, SectionRequest request) {
        Section section = findSectionOrThrow(id);
        section.setName(request.getName());

        if (request.getModuleId() != null) {
            Module module = moduleRepository.findById(request.getModuleId())
                    .orElseThrow(() -> new ResourceNotFoundException("Module", request.getModuleId()));
            section.setModule(module);
        } else {
            section.setModule(null);
        }

        if (request.getPosition() != null) {
            section.setPosition(request.getPosition());
        }

        Section saved = sectionRepository.save(section);
        return SectionResponse.fromEntity(saved);
    }

    public void deleteSection(Long id) {
        Section section = findSectionOrThrow(id);
        sectionRepository.delete(section);
    }

    public SectionResponse reorderSection(ReorderRequest request) {
        Section section = findSectionOrThrow(request.getId());

        Long moduleId = request.getNewModuleId();
        List<Section> siblings;

        if (moduleId != null) {
            Module module = moduleRepository.findById(moduleId)
                    .orElseThrow(() -> new ResourceNotFoundException("Module", moduleId));
            section.setModule(module);
            siblings = sectionRepository.findByModuleIdOrderByPositionAsc(moduleId);
        } else {
            section.setModule(null);
            siblings = sectionRepository.findByModuleIsNullOrderByPositionAsc();
        }

        siblings.remove(section);

        int newPos = Math.max(0, Math.min(request.getNewPosition(), siblings.size()));
        siblings.add(newPos, section);

        for (int i = 0; i < siblings.size(); i++) {
            siblings.get(i).setPosition(i);
        }

        sectionRepository.saveAll(siblings);
        return SectionResponse.fromEntity(section);
    }

    @Transactional(readOnly = true)
    public List<SectionResponse> getInboxSections() {
        return sectionRepository.findByModuleIsNullOrderByPositionAsc()
                .stream()
                .map(SectionResponse::fromEntity)
                .toList();
    }

    private Section findSectionOrThrow(Long id) {
        return sectionRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Section", id));
    }
}
