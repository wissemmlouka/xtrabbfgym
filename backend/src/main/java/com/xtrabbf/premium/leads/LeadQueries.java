package com.xtrabbf.premium.leads;

import com.xtrabbf.premium.common.AppProperties;
import com.xtrabbf.premium.common.PageResponse;
import com.xtrabbf.premium.common.Texts;
import com.xtrabbf.premium.leads.LeadDtos.LeadRow;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.function.Consumer;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.RowCallbackHandler;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

/** Read side of the lead table. Plain SQL, because the list joins, filters and sorts across four tables. */
@Repository
@RequiredArgsConstructor
public class LeadQueries {

    private static final int MAX_PAGE_SIZE = 100;
    private static final Map<String, String> SORTS = Map.of(
            "fullName", "lower(l.full_name)",
            "status", "l.status",
            "source", "l.source",
            "assignedUserName", "lower(u.full_name)",
            "createdAt", "l.created_at",
            "lastInteractionAt", "l.last_interaction_at",
            "nextFollowUpAt", "f.next_at");
    private static final String FROM = """
             from leads l
             left join users u on u.id = l.assigned_user_id
             left join campaigns c on c.id = l.campaign_id
            """;
    private static final String NEXT_FOLLOW_UP = """
             left join lateral (select min(scheduled_at) as next_at from follow_ups
                                where lead_id = l.id and status = 'PENDING') f on true
            """;
    private static final String COLUMNS = """
            select l.id, l.full_name, l.phone_number, l.fitness_objective, l.preferred_membership_duration,
                   l.request_type, l.source, l.medium, coalesce(c.name, l.campaign_name) as campaign,
                   l.assigned_user_id, u.full_name as assigned_name, l.status, l.created_at, l.last_interaction_at,
                   f.next_at, l.is_demo, l.anonymized_at is not null as anonymized
            """;

    private final NamedParameterJdbcTemplate jdbc;
    private final AppProperties app;

    /** @param onlyUser when set, restricts the result to the leads assigned to that employee */
    @Transactional(readOnly = true)
    public PageResponse<LeadRow> search(LeadSearch s, UUID onlyUser) {
        int size = Math.clamp(s.size() == null ? 25 : s.size(), 1, MAX_PAGE_SIZE);
        int page = Math.max(s.page() == null ? 0 : s.page(), 0);
        MapSqlParameterSource p = new MapSqlParameterSource("limit", size).addValue("offset", (long) page * size);
        String where = where(s, onlyUser, p);
        Long total = jdbc.queryForObject("select count(*)" + FROM + where, p, Long.class);
        List<LeadRow> rows = jdbc.query(COLUMNS + FROM + NEXT_FOLLOW_UP + where + orderBy(s) + " limit :limit offset :offset",
                p, (rs, i) -> row(rs));
        return new PageResponse<>(rows, page, size, total == null ? 0 : total);
    }

    /** Streams matching rows with a database cursor, so an export never holds every lead in memory. */
    @Transactional(readOnly = true)
    public void stream(LeadSearch s, UUID onlyUser, Consumer<LeadRow> consumer) {
        MapSqlParameterSource p = new MapSqlParameterSource();
        String where = where(s, onlyUser, p);
        NamedParameterJdbcTemplate cursor = new NamedParameterJdbcTemplate(jdbc.getJdbcTemplate().getDataSource());
        cursor.getJdbcTemplate().setFetchSize(500);
        cursor.query(COLUMNS + FROM + NEXT_FOLLOW_UP + where + orderBy(s), p,
                (RowCallbackHandler) rs -> consumer.accept(row(rs)));
    }

    @Transactional(readOnly = true)
    public List<String> sources(UUID onlyUser) {
        return jdbc.queryForList("select distinct source from leads where (cast(:u as uuid) is null or assigned_user_id = :u) order by 1",
                new MapSqlParameterSource("u", onlyUser), String.class);
    }

    private String where(LeadSearch s, UUID onlyUser, MapSqlParameterSource p) {
        List<String> and = new ArrayList<>();
        if (onlyUser != null) {
            and.add("l.assigned_user_id = :onlyUser");
            p.addValue("onlyUser", onlyUser);
        }
        String q = Texts.line(s.q());
        if (q != null) {
            String digits = q.replaceAll("\\D", "");
            boolean phone = digits.length() >= 3 && q.matches("[+\\d\\s().-]+");
            and.add(phone ? "l.phone_number like :q" : "l.full_name ilike :q");
            p.addValue("q", "%" + (phone ? digits : escapeLike(q)) + "%");
        }
        if (s.status() != null && !s.status().isEmpty()) {
            and.add("l.status in (:status)");
            p.addValue("status", s.status().stream().map(Enum::name).toList());
        }
        if (Texts.line(s.source()) != null) {
            and.add("l.source = :source");
            p.addValue("source", s.source());
        }
        if (s.campaignId() != null) {
            and.add("l.campaign_id = :campaign");
            p.addValue("campaign", s.campaignId());
        }
        if (Boolean.TRUE.equals(s.unassigned())) {
            and.add("l.assigned_user_id is null");
        } else if (s.assignedUserId() != null) {
            and.add("l.assigned_user_id = :assigned");
            p.addValue("assigned", s.assignedUserId());
        }
        if (s.from() != null) {
            and.add("l.created_at >= :from");
            p.addValue("from", Timestamp.from(s.from().atStartOfDay(app.timezone()).toInstant()));
        }
        if (s.to() != null) {
            and.add("l.created_at < :to");
            p.addValue("to", Timestamp.from(s.to().plusDays(1).atStartOfDay(app.timezone()).toInstant()));
        }
        return and.isEmpty() ? "" : " where " + String.join(" and ", and);
    }

    private static String orderBy(LeadSearch s) {
        String column = SORTS.getOrDefault(s.sort() == null ? "" : s.sort(), "l.created_at");
        String direction = "asc".equalsIgnoreCase(s.direction()) ? "asc" : "desc";
        return " order by " + column + " " + direction + " nulls last, l.id";
    }

    private static String escapeLike(String q) {
        return q.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_");
    }

    private static LeadRow row(ResultSet rs) throws SQLException {
        return new LeadRow(rs.getObject("id", UUID.class), rs.getString("full_name"), rs.getString("phone_number"),
                value(FitnessObjective.class, rs.getString("fitness_objective")),
                value(MembershipDuration.class, rs.getString("preferred_membership_duration")),
                RequestType.valueOf(rs.getString("request_type")), rs.getString("source"), rs.getString("medium"),
                rs.getString("campaign"), rs.getObject("assigned_user_id", UUID.class), rs.getString("assigned_name"),
                LeadStatus.valueOf(rs.getString("status")), instant(rs, "created_at"),
                instant(rs, "last_interaction_at"), instant(rs, "next_at"), rs.getBoolean("is_demo"),
                rs.getBoolean("anonymized"));
    }

    private static <E extends Enum<E>> E value(Class<E> type, String s) {
        return s == null ? null : Enum.valueOf(type, s);
    }

    private static Instant instant(ResultSet rs, String column) throws SQLException {
        Timestamp t = rs.getTimestamp(column);
        return t == null ? null : t.toInstant();
    }
}
