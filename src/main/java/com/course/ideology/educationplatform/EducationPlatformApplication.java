package com.course.ideology.educationplatform;

import io.github.cdimascio.dotenv.Dotenv;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableAsync;

/**
 * Main application entry point.
 * @EnableAsync activates the documentProcessingExecutor for AI processing tasks.
 */
@SpringBootApplication
@EnableAsync
public class EducationPlatformApplication {

    public static void main(String[] args) {
        // Load environment variables from .env file
        Dotenv dotenv = Dotenv.configure().load();
        dotenv.entries().forEach(entry -> System.setProperty(entry.getKey(), entry.getValue()));
        
        // Enforce UTF-8 as early as possible for Windows compatibility
        System.setProperty("file.encoding", "UTF-8");
        System.setProperty("stdout.encoding", "UTF-8");
        SpringApplication.run(EducationPlatformApplication.class, args);
    }
}
