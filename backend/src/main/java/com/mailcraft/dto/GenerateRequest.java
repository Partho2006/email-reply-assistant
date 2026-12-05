package com.mailcraft.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** The browser sends only the prompt. The API key and model are controlled by the server (.env). */
public record GenerateRequest(
        @NotBlank @Size(max = 4000) String system,
        @NotBlank @Size(max = 40000) String prompt) {
}
