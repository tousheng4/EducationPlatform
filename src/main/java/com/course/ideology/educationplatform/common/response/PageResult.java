package com.course.ideology.educationplatform.common.response;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.util.List;

/**
 * Standard paginated result container.
 * Field names match Spring Data Page interface for frontend compatibility.
 */
@Getter
@NoArgsConstructor
@AllArgsConstructor
public class PageResult<T> {

    @JsonProperty("content")
    private List<T> items;

    @JsonProperty("totalElements")
    private long total;

    @JsonProperty("number")
    private int page;

    @JsonProperty("size")
    private int pageSize;

    @JsonProperty("totalPages")
    private int totalPages;

    @JsonProperty("first")
    private boolean first;

    @JsonProperty("last")
    private boolean last;

    public static <T> PageResult<T> of(List<T> items, long total, int page, int pageSize) {
        int totalPages = (int) Math.ceil((double) total / pageSize);
        boolean isFirst = page == 0;
        boolean isLast = page >= totalPages - 1;
        PageResult<T> result = new PageResult<>();
        result.items = items;
        result.total = total;
        result.page = page;
        result.pageSize = pageSize;
        result.totalPages = totalPages;
        result.first = isFirst;
        result.last = isLast;
        return result;
    }
}
