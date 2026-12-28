package com.fayas.backend.repository;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

/** One row of a "how many for each id" query. An id with no rows is missing. */
public interface IdCount {

    Long getId();

    Long getTotal();

    static Map<Long, Long> toMap(List<IdCount> rows) {
        Map<Long, Long> counts = new HashMap<>();
        rows.forEach(r -> counts.put(r.getId(), r.getTotal()));
        return counts;
    }
}
