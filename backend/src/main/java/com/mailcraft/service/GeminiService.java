package com.mailcraft.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.mailcraft.config.DotEnv;
import com.mailcraft.dto.GenerateRequest;
import jakarta.annotation.PostConstruct;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.ArrayList;
import java.util.Iterator;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;
import java.util.function.Consumer;
import java.util.stream.Collectors;
import java.util.stream.Stream;

/**
 * Streams text from Gemini. The API key and model come only from the server's environment
 * (.env file or real environment variables); they are never accepted from the browser.
 */
@Service
public class GeminiService {

    private static final Logger log = LoggerFactory.getLogger(GeminiService.class);

    /** Tried in order when the configured model has been retired (HTTP 404). */
    private static final List<String> FALLBACK_MODELS = List.of("gemini-3.5-flash-lite", "gemini-3.8-flash");

    private final HttpClient http = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(10))
            .build();
    private final ObjectMapper mapper;
    private final String baseUrl;
    private final String apiKey;
    private final String configuredModel;

    public GeminiService(ObjectMapper mapper,
                         @Value("${mailcraft.gemini.base-url}") String baseUrl,
                         @Value("${mailcraft.gemini.default-model}") String defaultModel) {
        this.mapper = mapper;
        this.baseUrl = baseUrl;
        this.apiKey = DotEnv.get("GEMINI_API_KEY");
        String model = DotEnv.get("GEMINI_MODEL");
        this.configuredModel = model.isEmpty() ? defaultModel : model;
    }

    @PostConstruct
    void logStatus() {
        if (hasKey()) {
            log.info("Gemini API key loaded ({} characters). Model: {}", apiKey.length(), configuredModel);
        } else {
            log.warn("NO Gemini API key found. Put GEMINI_API_KEY=... in backend/.env and restart the backend.");
        }
    }

    public boolean hasKey() {
        return !apiKey.isEmpty();
    }

    public String model() {
        return configuredModel;
    }

    public void stream(GenerateRequest req, Consumer<String> onText) throws IOException, InterruptedException {
        if (!hasKey()) {
            throw new GeminiException(401,
                    "The server has no Gemini API key. Add GEMINI_API_KEY=... to backend/.env and restart the backend.");
        }

        Set<String> candidates = new LinkedHashSet<>();
        candidates.add(configuredModel);
        candidates.addAll(FALLBACK_MODELS);

        GeminiException lastNotFound = null;
        List<String> tried = new ArrayList<>();
        for (String model : candidates) {
            tried.add(model);
            try {
                streamWithModel(model, req, onText);
                return;
            } catch (GeminiException e) {
                if (e.getStatus() != 404) {
                    throw e;
                }
                log.warn("Model {} is not available (404). Trying the next one.", model);
                lastNotFound = e;
            }
        }
        throw new GeminiException(404, "None of these models are available to your key: " + String.join(", ", tried)
                + ". Set GEMINI_MODEL in backend/.env to a current model. " + (lastNotFound == null ? "" : lastNotFound.getMessage()));
    }

    private void streamWithModel(String model, GenerateRequest req, Consumer<String> onText)
            throws IOException, InterruptedException {

        HttpRequest request = HttpRequest.newBuilder(
                        URI.create(baseUrl + "/models/" + model + ":streamGenerateContent?alt=sse"))
                .timeout(Duration.ofSeconds(90))
                .header("Content-Type", "application/json")
                .header("x-goog-api-key", apiKey)
                .POST(HttpRequest.BodyPublishers.ofString(buildBody(req)))
                .build();

        HttpResponse<Stream<String>> response = http.send(request, HttpResponse.BodyHandlers.ofLines());

        if (response.statusCode() != 200) {
            String raw;
            try (Stream<String> lines = response.body()) {
                raw = lines.collect(Collectors.joining("\n"));
            }
            throw new GeminiException(response.statusCode(), friendlyError(response.statusCode(), raw));
        }

        boolean gotText = false;
        String finishReason = "";
        try (Stream<String> lines = response.body()) {
            Iterator<String> it = lines.iterator();
            while (it.hasNext()) {
                String line = it.next();
                if (!line.startsWith("data:")) {
                    continue;
                }
                String payload = line.substring(5).trim();
                if (payload.isEmpty()) {
                    continue;
                }
                JsonNode node = mapper.readTree(payload);
                String block = node.path("promptFeedback").path("blockReason").asText("");
                if (!block.isEmpty()) {
                    throw new GeminiException(422, "Gemini blocked this request (" + block + "). Try rephrasing it.");
                }
                JsonNode candidate = node.path("candidates").path(0);
                String reason = candidate.path("finishReason").asText("");
                if (!reason.isEmpty()) {
                    finishReason = reason;
                }
                StringBuilder text = new StringBuilder();
                for (JsonNode part : candidate.path("content").path("parts")) {
                    if (!part.path("thought").asBoolean(false)) {
                        text.append(part.path("text").asText(""));
                    }
                }
                if (text.length() > 0) {
                    gotText = true;
                    onText.accept(text.toString());
                }
            }
        }
        if (!gotText) {
            throw new GeminiException(422, "Gemini returned no text"
                    + (finishReason.isEmpty() ? "." : " (finish reason: " + finishReason + ")."));
        }
    }

    private String buildBody(GenerateRequest req) throws IOException {
        ObjectNode root = mapper.createObjectNode();
        root.putObject("systemInstruction").putArray("parts").addObject().put("text", req.system());
        ObjectNode user = root.putArray("contents").addObject();
        user.put("role", "user");
        ArrayNode parts = user.putArray("parts");
        if (req.attachments() != null) {
            // Documents first, then the instruction text (Gemini's recommended order).
            for (GenerateRequest.Attachment file : req.attachments()) {
                parts.addObject().putObject("inlineData")
                        .put("mimeType", file.mimeType())
                        .put("data", file.data());
            }
        }
        parts.addObject().put("text", req.prompt());
        // No temperature / sampling parameters: newer Gemini models ignore them or reject them.
        return mapper.writeValueAsString(root);
    }

    private String friendlyError(int status, String raw) {
        String message = "";
        try {
            message = mapper.readTree(raw).path("error").path("message").asText("");
        } catch (IOException ignored) {
            // not JSON
        }
        String lower = message.toLowerCase();
        if (lower.contains("leaked")) {
            return "Google disabled this API key because it was exposed publicly. Create a new key at "
                    + "https://aistudio.google.com/apikey and put it in backend/.env.";
        }
        return switch (status) {
            case 400 -> lower.contains("api key")
                    ? "Google rejected the API key. Check GEMINI_API_KEY in backend/.env (no quotes or spaces)."
                    : "Gemini rejected the request: " + message;
            case 401, 403 -> "Google refused the API key (" + (message.isEmpty() ? "HTTP " + status : message)
                    + "). Create a new key at https://aistudio.google.com/apikey.";
            case 429 -> "Gemini quota or rate limit reached. Wait a minute and try again.";
            case 404 -> message.isEmpty() ? "Model not found." : message;
            default -> message.isEmpty() ? "Gemini returned HTTP " + status + "." : message;
        };
    }
}
