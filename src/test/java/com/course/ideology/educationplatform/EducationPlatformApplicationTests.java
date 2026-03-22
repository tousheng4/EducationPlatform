package com.course.ideology.educationplatform;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;

/**
 * Application context smoke test.
 * Verifies that the Spring context loads without errors.
 */
@SpringBootTest
@ActiveProfiles("test")
class EducationPlatformApplicationTests {

    @Test
    void contextLoads() {
        // Verifies that Spring context starts without exceptions.
    }
}
