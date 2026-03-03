package com.dome.todo.service;

import com.dome.todo.dto.ProjectRequest;
import com.dome.todo.dto.ProjectResponse;
import com.dome.todo.dto.SectionResponse;
import com.dome.todo.dto.TaskResponse;
import com.dome.todo.entity.Project;
import com.dome.todo.exception.ResourceNotFoundException;
import com.dome.todo.repository.ProjectRepository;
import com.dome.todo.repository.SectionRepository;
import com.dome.todo.repository.TaskRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional
public class ProjectService {

    private final ProjectRepository projectRepository;
    private final TaskRepository taskRepository;
    private final SectionRepository sectionRepository;

    @Transactional(readOnly = true)
    public List<ProjectResponse> getAllProjects() {
        return projectRepository.findAllByOrderByCreatedAtDesc()
                .stream()
                .map(ProjectResponse::fromEntity)
                .toList();
    }

    @Transactional(readOnly = true)
    public ProjectResponse getProjectById(Long id) {
        Project project = findProjectOrThrow(id);
        return ProjectResponse.fromEntity(project);
    }

    public ProjectResponse createProject(ProjectRequest request) {
        Project project = Project.builder()
                .name(request.getName())
                .color(request.getColor())
                .icon(request.getIcon())
                .build();
        Project saved = projectRepository.save(project);
        return ProjectResponse.fromEntity(saved);
    }

    public ProjectResponse updateProject(Long id, ProjectRequest request) {
        Project project = findProjectOrThrow(id);
        project.setName(request.getName());
        project.setColor(request.getColor());
        project.setIcon(request.getIcon());
        Project saved = projectRepository.save(project);
        return ProjectResponse.fromEntity(saved);
    }

    public void deleteProject(Long id) {
        Project project = findProjectOrThrow(id);
        projectRepository.delete(project);
    }

    @Transactional(readOnly = true)
    public List<TaskResponse> getTasksForProject(Long projectId) {
        findProjectOrThrow(projectId);
        return taskRepository.findByProjectIdOrderByPositionAsc(projectId)
                .stream()
                .map(TaskResponse::fromEntity)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<SectionResponse> getSectionsForProject(Long projectId) {
        findProjectOrThrow(projectId);
        return sectionRepository.findByProjectIdOrderByPositionAsc(projectId)
                .stream()
                .map(SectionResponse::fromEntity)
                .toList();
    }

    private Project findProjectOrThrow(Long id) {
        return projectRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Project", id));
    }
}
