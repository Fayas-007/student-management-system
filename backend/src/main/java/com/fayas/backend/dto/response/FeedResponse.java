package com.fayas.backend.dto.response;

import java.util.List;
import java.util.function.Function;

/** Newest first. For the next page, send the id of the last item as "before". */
public record FeedResponse<T>(List<T> items, boolean hasMore) {

    public static final int MAX_LIMIT = 50;

    public static int limit(int requested) {
        return Math.max(1, Math.min(requested, MAX_LIMIT));
    }

    // rows was loaded with one row more than the limit, to see if there is a next page.
    public static <E, T> FeedResponse<T> of(List<E> rows, int limit, Function<E, T> toResponse) {
        return new FeedResponse<>(
                rows.stream().limit(limit).map(toResponse).toList(),
                rows.size() > limit);
    }
}
