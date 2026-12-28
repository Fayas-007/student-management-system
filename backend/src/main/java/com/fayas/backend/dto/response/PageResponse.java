package com.fayas.backend.dto.response;

import java.util.List;
import java.util.function.Function;

import org.springframework.data.domain.Page;

/** One page of a list. page starts at 0. */
public record PageResponse<T>(
        List<T> items, int page, int size, long totalItems, int totalPages) {

    public static <E, T> PageResponse<T> of(Page<E> page, Function<E, T> toResponse) {
        return new PageResponse<>(
                page.getContent().stream().map(toResponse).toList(),
                page.getNumber(), page.getSize(),
                page.getTotalElements(), page.getTotalPages());
    }
}
