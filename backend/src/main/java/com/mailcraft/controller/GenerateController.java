package com.mailcraft.controller;

import com.mailcraft.dto.GenerateRequest;
import com.mailcraft.service.GeminiException;
import com.mailcraft.service.GeminiService;
import jakarta.annotation.PreDestroy;
import jakarta.validation.Valid;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.util.Map;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

@RestController
@RequestMapping("/api")
public class GenerateController {

    private static final Logger log = LoggerFactory.getLogger(GenerateController.class);

    private final GeminiService gemini;
    private final ExecutorService executor = Executors.newCachedThreadPool();

    public GenerateController(GeminiService gemini) {
        this.gemini = gemini;
    }

    @GetMapping("/health")
    public Map<String, Object> health() {
        return Map.of("status", "ok", "serverKeyConfigured", gemini.hasKey(), "model", gemini.model());
    }

    /**
     * Streams the model output as Server-Sent Events.
     * Text deltas arrive as the default "message" event with {"text": "..."}.
     * The stream ends with a "done" event, or an "error" event with {"message": "..."}.
     */
    @PostMapping(value = "/generate", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public SseEmitter generate(@Valid @RequestBody GenerateRequest request) {

        SseEmitter emitter = new SseEmitter(120_000L);

        executor.execute(() -> {
            try {
                gemini.stream(request, text -> {
                    try {
                        emitter.send(SseEmitter.event().data(Map.of("text", text), MediaType.APPLICATION_JSON));
                    } catch (IOException e) {
                        throw new UncheckedIOException(e);
                    }
                });
                emitter.send(SseEmitter.event().name("done").data("{}", MediaType.APPLICATION_JSON));
                emitter.complete();
            } catch (UncheckedIOException clientGone) {
                emitter.complete();
            } catch (GeminiException e) {
                sendError(emitter, e.getMessage());
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
                sendError(emitter, "The request was interrupted.");
            } catch (Exception e) {
                log.error("Generation failed", e);
                sendError(emitter, "Could not reach Gemini. Try again in a moment.");
            }
        });

        return emitter;
    }

    private void sendError(SseEmitter emitter, String message) {
        try {
            emitter.send(SseEmitter.event().name("error")
                    .data(Map.of("message", message), MediaType.APPLICATION_JSON));
        } catch (IOException ignored) {
            // client already disconnected
        }
        emitter.complete();
    }

    @PreDestroy
    void shutdown() {
        executor.shutdownNow();
    }
}
