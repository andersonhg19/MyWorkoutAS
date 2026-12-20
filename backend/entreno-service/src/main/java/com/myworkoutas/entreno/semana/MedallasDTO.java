package com.myworkoutas.entreno.semana;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.util.List;

/** Las medallas que la persona ya tiene: familia y escalon, como {@code km-25}. */
public record MedallasDTO(
        @NotNull @Size(max = 80) List<@NotNull @Pattern(regexp = "[a-z]{2,12}-[0-9]{1,6}") String> medallas) { }
