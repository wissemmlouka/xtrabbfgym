package com.xtrabbf.premium.schedule;

import com.xtrabbf.premium.common.content.ContentRepository;
import java.util.List;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.Query;

public interface ClassSessionRepository extends ContentRepository<ClassSession> {

    @Override
    @EntityGraph(attributePaths = {"activity", "coach"})
    @Query("select s from ClassSession s order by s.dayOfWeek, s.startTime")
    List<ClassSession> findAllByOrderBySortOrderAscCreatedAtAsc();

    @EntityGraph(attributePaths = {"activity", "coach"})
    @Query("""
            select s from ClassSession s
            where s.published = true and s.activity.published = true order by s.dayOfWeek, s.startTime""")
    List<ClassSession> findVisible();
}
