package com.dome.todo.service;

import com.dome.todo.dto.ReorderRequest;
import com.dome.todo.dto.SectionRequest;
import com.dome.todo.dto.SectionResponse;
import com.dome.todo.entity.Project;
import com.dome.todo.entity.Section;
import com.dome.todo.exception.ResourceNotFoundException;
import com.dome.todo.repository.ProjectRepository;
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
    private final ProjectRepository projectRepository;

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

        if (request.getProjectId() != null) {
            Project project = projectRepository.findById(request.getProjectId())
                    .orElseThrow(() -> new ResourceNotFoundException("Project", request.getProjectId()));
            section.setProject(project);
            int maxPosition = sectionRepository.findMaxPositionByProjectId(request.getProjectId());
            section.setPosition(request.getPosition() != null ? request.getPosition() : maxPosition + 1);
        } else {
            int maxPosition = sectionRepository.findMaxPositionByProjectIsNull();
            section.setPosition(request.getPosition() != null ? request.getPosition() : maxPosition + 1);
        }

        Section saved = sectionRepository.save(section);
        return SectionResponse.fromEntity(saved);
    }

    public SectionResponse updateSection(Long id, SectionRequest request) {
        Section section = findSectionOrThrow(id);
        section.setName(request.getName());

        if (request.getProjectId() != null) {
            Project project = projectRepository.findById(request.getProjectId())
                    .orElseThrow(() -> new ResourceNotFoundException("Project", request.getProjectId()));
            section.setProject(project);
        } else {
            section.setProject(null);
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

        Long projectId = request.getNewProjectId();
        List<Section> siblings;

        if (projectId != null) {
            Project project = projectRepository.findById(projectId)
                    .orElseThrow(() -> new ResourceNotFoundException("Project", projectId));
            section.setProject(project);
            siblings = sectionRepository.findByProjectIdOrderByPositionAsc(projectId);
        } else {
            section.setProject(null);
            siblings = sectionRepository.findByProjectIsNullOrderByPositionAsc();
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
        return sectionRepository.findByProjectIsNullOrderByPositionAsc()
                .stream()
                .map(SectionResponse::fromEntity)
                .toList();
    }

    private Section findSectionOrThrow(Long id) {
        return sectionRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Section", id));
    }
}
