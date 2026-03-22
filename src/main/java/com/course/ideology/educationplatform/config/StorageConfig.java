package com.course.ideology.educationplatform.config;

import jakarta.annotation.PostConstruct;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;

/**
 * Ensures local storage directories exist on application startup.
 */
@Slf4j
@Configuration
public class StorageConfig {

    @Value("${app.storage.root-path}")
    private String rootPath;

    @PostConstruct
    public void initStorageDirectories() throws IOException {
        log.info("Initializing storage directories with root path: {}", rootPath);
        String[] subdirs = {"uploads", "previews", "processed", "exports", "vector_index"};
        for (String dir : subdirs) {
            Path path = Paths.get(rootPath, dir);
            if (!Files.exists(path)) {
                Files.createDirectories(path);
                log.info("Created storage directory: {}", path.toAbsolutePath());
            } else {
                log.debug("Storage directory already exists: {}", path.toAbsolutePath());
            }
        }
        log.info("Storage initialization completed");
    }

    public Path getUploadPath() {
        Path uploadPath = Paths.get(rootPath, "uploads");
        log.debug("Getting upload path: {}", uploadPath.toAbsolutePath());
        return uploadPath;
    }

    public Path getExportPath() {
        return Paths.get(rootPath, "exports");
    }
}
