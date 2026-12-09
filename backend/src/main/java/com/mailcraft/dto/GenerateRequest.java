package com.mailcraft.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.util.List;

/** The browser sends only the prompt (and optional documents). The API key and model stay on the server. */
public record GenerateRequest(
        @NotBlank @Size(max = 4000) String system,
        @NotBlank @Size(max = 40000) String prompt,
        @Size(max = 3) @Valid List<Attachment> attachments) {

    /** A PDF or image, base64 encoded, passed to Gemini as inline data. */
    public record Attachment(
            @NotBlank @Pattern(regexp = "^(application/pdf|image/png|image/jpeg|image/webp)$",
                    message = "unsupported file type") String mimeType,
            @NotBlank @Size(max = 8_000_000) String data) {
    }
}
