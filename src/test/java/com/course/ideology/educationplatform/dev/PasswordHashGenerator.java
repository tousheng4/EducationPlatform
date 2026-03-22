package com.course.ideology.educationplatform.dev;

import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

/**
 * Dev-only helper: run with {@code mvn -q test-compile exec:java} to print BCrypt hashes
 * matching production {@link org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder}.
 */
public final class PasswordHashGenerator {

    public static void main(String[] args) {
        BCryptPasswordEncoder enc = new BCryptPasswordEncoder();
        String[] pwds = {"Admin@123456", "Teacher@123456", "Student@123456"};
        for (String p : pwds) {
            String h = enc.encode(p);
            boolean ok = enc.matches(p, h);
            System.out.println(p + " => " + h + " (matches=" + ok + ")");
        }
    }
}
