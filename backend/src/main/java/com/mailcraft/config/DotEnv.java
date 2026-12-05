package com.mailcraft.config;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Minimal .env reader. Tolerates a UTF-8 BOM (Windows Notepad), "export " prefixes,
 * quotes around values and CRLF line endings. Real environment variables take priority.
 */
public final class DotEnv {

    private static final List<Path> CANDIDATES = List.of(
            Path.of(".env"), Path.of("backend", ".env"), Path.of("..", "backend", ".env"));
    private static final Map<String, String> VALUES = load();

    private DotEnv() {
    }

    public static String get(String key) {
        String env = System.getenv(key);
        if (env != null && !clean(env).isEmpty()) {
            return clean(env);
        }
        String value = VALUES.get(key);
        return value == null ? "" : value;
    }

    public static String clean(String raw) {
        String value = raw.replace("\uFEFF", "").trim();
        if (value.length() >= 2 && (value.startsWith("\"") && value.endsWith("\"")
                || value.startsWith("'") && value.endsWith("'"))) {
            value = value.substring(1, value.length() - 1).trim();
        }
        return value;
    }

    private static Map<String, String> load() {
        Map<String, String> values = new HashMap<>();
        for (Path path : CANDIDATES) {
            if (!Files.isRegularFile(path)) {
                continue;
            }
            try {
                for (String line : Files.readAllLines(path, StandardCharsets.UTF_8)) {
                    String text = line.replace("\uFEFF", "").trim();
                    if (text.isEmpty() || text.startsWith("#")) {
                        continue;
                    }
                    if (text.startsWith("export ")) {
                        text = text.substring(7).trim();
                    }
                    int eq = text.indexOf('=');
                    if (eq > 0) {
                        values.putIfAbsent(text.substring(0, eq).trim(), clean(text.substring(eq + 1)));
                    }
                }
            } catch (IOException ignored) {
                // unreadable file: treated as absent
            }
        }
        return values;
    }
}
