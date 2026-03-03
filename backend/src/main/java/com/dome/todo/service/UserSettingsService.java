package com.dome.todo.service;

import com.dome.todo.dto.UserSettingsRequest;
import com.dome.todo.dto.UserSettingsResponse;
import com.dome.todo.entity.UserSettings;
import com.dome.todo.repository.UserSettingsRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional
public class UserSettingsService {

    private final UserSettingsRepository userSettingsRepository;

    /**
     * Gets the user settings. Since this is a single-user app, we always
     * work with the first (and only) settings record. If none exists, we
     * create a default one.
     */
    public UserSettingsResponse getSettings() {
        UserSettings settings = getOrCreateSettings();
        return UserSettingsResponse.fromEntity(settings);
    }

    public UserSettingsResponse updateSettings(UserSettingsRequest request) {
        UserSettings settings = getOrCreateSettings();

        if (request.getTheme() != null) {
            settings.setTheme(request.getTheme());
        }
        if (request.getDefaultView() != null) {
            settings.setDefaultView(request.getDefaultView());
        }

        UserSettings saved = userSettingsRepository.save(settings);
        return UserSettingsResponse.fromEntity(saved);
    }

    private UserSettings getOrCreateSettings() {
        return userSettingsRepository.findAll()
                .stream()
                .findFirst()
                .orElseGet(() -> userSettingsRepository.save(
                        UserSettings.builder()
                                .theme("light")
                                .defaultView("list")
                                .build()
                ));
    }
}
