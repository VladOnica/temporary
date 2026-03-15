package com.dome.todo.service;

import com.dome.todo.dto.ModuleRequest;
import com.dome.todo.dto.ModuleResponse;
import com.dome.todo.dto.SectionResponse;
import com.dome.todo.dto.TaskResponse;
import com.dome.todo.entity.Module;
import com.dome.todo.exception.ResourceNotFoundException;
import com.dome.todo.repository.ModuleRepository;
import com.dome.todo.repository.SectionRepository;
import com.dome.todo.repository.TaskRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional
public class ModuleService {

    private final ModuleRepository moduleRepository;
    private final TaskRepository taskRepository;
    private final SectionRepository sectionRepository;

    @Transactional(readOnly = true)
    public List<ModuleResponse> getAllModules() {
        return moduleRepository.findAllByOrderByCreatedAtDesc()
                .stream()
                .map(ModuleResponse::fromEntity)
                .toList();
    }

    @Transactional(readOnly = true)
    public ModuleResponse getModuleById(Long id) {
        Module module = findModuleOrThrow(id);
        return ModuleResponse.fromEntity(module);
    }

    public ModuleResponse createModule(ModuleRequest request) {
        Module module = Module.builder()
                .name(request.getName())
                .color(request.getColor())
                .icon(request.getIcon())
                .build();
        Module saved = moduleRepository.save(module);
        return ModuleResponse.fromEntity(saved);
    }

    public ModuleResponse updateModule(Long id, ModuleRequest request) {
        Module module = findModuleOrThrow(id);
        module.setName(request.getName());
        module.setColor(request.getColor());
        module.setIcon(request.getIcon());
        Module saved = moduleRepository.save(module);
        return ModuleResponse.fromEntity(saved);
    }

    public void deleteModule(Long id) {
        Module module = findModuleOrThrow(id);
        moduleRepository.delete(module);
    }

    @Transactional(readOnly = true)
    public List<TaskResponse> getTasksForModule(Long moduleId) {
        findModuleOrThrow(moduleId);
        return taskRepository.findByModuleIdOrderByPositionAsc(moduleId)
                .stream()
                .map(TaskResponse::fromEntity)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<SectionResponse> getSectionsForModule(Long moduleId) {
        findModuleOrThrow(moduleId);
        return sectionRepository.findByModuleIdOrderByPositionAsc(moduleId)
                .stream()
                .map(SectionResponse::fromEntity)
                .toList();
    }

    private Module findModuleOrThrow(Long id) {
        return moduleRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Module", id));
    }
}
