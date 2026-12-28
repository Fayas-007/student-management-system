package com.fayas.backend.dto.request;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;

import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.domain.Sort.Direction;
import org.springframework.data.jpa.domain.JpaSort;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

/**
 * Query parameters of every paged list: ?page=0&size=20&search=..&sort=name&dir=desc
 * Pages start at 0. Without "page" the same URL returns the whole list.
 */
public record PageParams(Integer page, Integer size, String search, String sort, String dir) {

    private static final int DEFAULT_SIZE = 20;
    private static final int MAX_SIZE = 100;

    /**
     * columns: the names a client may sort by, and the query expressions behind
     * them. Nothing else is accepted, so a client cannot sort by hidden columns.
     * The id is always last, so rows never jump between pages.
     */
    public Pageable toPageable(Map<String, List<String>> columns, String defaultSort, String idColumn) {

        int number = page == null ? 0 : page;
        int rows = size == null ? DEFAULT_SIZE : size;

        if (number < 0) {
            throw badRequest("page must be 0 or more");
        }
        if (rows < 1 || rows > MAX_SIZE) {
            throw badRequest("size must be between 1 and " + MAX_SIZE);
        }

        // The database counts rows up to this number.
        if ((long) number * rows > Integer.MAX_VALUE) {
            throw badRequest("page is too high");
        }

        List<String> expressions = columns.get(blank(sort) ? defaultSort : sort);

        if (expressions == null) {
            throw badRequest("sort must be one of: "
                    + String.join(", ", columns.keySet().stream().sorted().toList()));
        }

        List<String> all = new ArrayList<>(expressions);
        all.add(idColumn);

        return PageRequest.of(number, rows, JpaSort.unsafe(direction(), all));
    }

    /** The search text as a LIKE pattern in lower case. "!" is the escape character. */
    public String pattern() {

        if (blank(search)) {
            return "%";
        }

        String text = search.trim().toLowerCase()
                .replace("!", "!!")
                .replace("%", "!%")
                .replace("_", "!_");

        return "%" + text + "%";
    }

    private Direction direction() {

        if (blank(dir) || "asc".equalsIgnoreCase(dir)) {
            return Sort.Direction.ASC;
        }
        if ("desc".equalsIgnoreCase(dir)) {
            return Sort.Direction.DESC;
        }
        throw badRequest("dir must be asc or desc");
    }

    private static boolean blank(String s) {
        return s == null || s.isBlank();
    }

    private static ResponseStatusException badRequest(String message) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }
}
