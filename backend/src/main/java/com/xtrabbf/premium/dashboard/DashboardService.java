package com.xtrabbf.premium.dashboard;

import com.xtrabbf.premium.common.ApiException;
import com.xtrabbf.premium.common.AppProperties;
import com.xtrabbf.premium.leads.LeadStatus;
import java.sql.Timestamp;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Figures for the overview page, always computed from the leads table.
 * Totals and rates describe the leads created in the period, by their status today.
 */
@Service
@RequiredArgsConstructor
public class DashboardService {

    public enum Bucket { DAY, WEEK, MONTH }

    /** created: leads received in the interval. converted: leads that became members in the interval. */
    public record Point(LocalDate start, long created, long converted) {
    }

    public record SourceRow(String source, long leads, long qualified, long converted) {
    }

    public record Dashboard(LocalDate from, LocalDate to, Bucket bucket, long total, Map<LeadStatus, Long> byStatus,
            Double conversionRate, long previousTotal, long unassigned, boolean containsDemoData, List<Point> trend,
            List<SourceRow> sources) {
    }

    private final NamedParameterJdbcTemplate jdbc;
    private final AppProperties app;

    @Transactional(readOnly = true)
    public Dashboard get(LocalDate from, LocalDate to, Bucket bucket, UUID onlyUser) {
        LocalDate end = to == null ? LocalDate.now(app.timezone()) : to;
        LocalDate start = from == null ? end.minusDays(29) : from;
        long days = ChronoUnit.DAYS.between(start, end) + 1;
        if (days < 1 || days > 1100) {
            throw ApiException.badRequest("INVALID_RANGE", "Choisissez une période de 1 jour à 3 ans.");
        }
        Bucket step = bucket != null ? bucket : days <= 45 ? Bucket.DAY : days <= 200 ? Bucket.WEEK : Bucket.MONTH;
        MapSqlParameterSource p = new MapSqlParameterSource()
                .addValue("from", at(start)).addValue("to", at(end.plusDays(1)))
                .addValue("previous", at(start.minusDays(days)))
                .addValue("tz", app.timezone().getId())
                .addValue("firstDay", start).addValue("lastDay", end)
                .addValue("bucket", step.name().toLowerCase())
                .addValue("user", onlyUser);
        String mine = onlyUser == null ? "" : " and assigned_user_id = :user";

        Map<LeadStatus, Long> byStatus = new EnumMap<>(LeadStatus.class);
        for (LeadStatus s : LeadStatus.values()) {
            byStatus.put(s, 0L);
        }
        jdbc.query("select status, count(*) from leads where created_at >= :from and created_at < :to" + mine
                + " group by status", p, rs -> {
                    byStatus.put(LeadStatus.valueOf(rs.getString(1)), rs.getLong(2));
                });
        long total = byStatus.values().stream().mapToLong(Long::longValue).sum();

        return new Dashboard(start, end, step, total, byStatus,
                total == 0 ? null : (double) byStatus.get(LeadStatus.CONVERTED) / total,
                count("created_at >= :previous and created_at < :from" + mine, p),
                count("created_at >= :from and created_at < :to and assigned_user_id is null"
                        + " and status not in ('CONVERTED', 'LOST')" + mine, p),
                count("is_demo" + mine, p) > 0, trend(p, mine), sources(p, mine));
    }

    private long count(String where, MapSqlParameterSource p) {
        Long n = jdbc.queryForObject("select count(*) from leads where " + where, p, Long.class);
        return n == null ? 0 : n;
    }

    /** Empty intervals are part of the series, so a quiet week reads as zero and not as a gap. */
    private List<Point> trend(MapSqlParameterSource p, String mine) {
        return jdbc.query("""
                with steps as (
                    select generate_series(date_trunc(:bucket, cast(:firstDay as timestamp)), cast(:lastDay as timestamp),
                                           cast('1 ' || :bucket as interval)) as step
                ), created as (
                    select date_trunc(:bucket, created_at at time zone :tz) as step, count(*) as n
                    from leads where created_at >= :from and created_at < :to %1$s group by 1
                ), converted as (
                    select date_trunc(:bucket, h.changed_at at time zone :tz) as step, count(distinct h.lead_id) as n
                    from lead_status_history h join leads l on l.id = h.lead_id
                    where h.new_status = 'CONVERTED' and l.status = 'CONVERTED'
                      and h.changed_at >= :from and h.changed_at < :to %1$s
                    group by 1
                )
                select s.step, coalesce(c.n, 0), coalesce(v.n, 0)
                from steps s left join created c using (step) left join converted v using (step) order by s.step
                """.formatted(mine), p, (rs, i) -> new Point(rs.getTimestamp(1).toLocalDateTime().toLocalDate(),
                rs.getLong(2), rs.getLong(3)));
    }

    private List<SourceRow> sources(MapSqlParameterSource p, String mine) {
        return jdbc.query("""
                select source, count(*) as leads,
                       count(*) filter (where status in ('INTERESTED', 'VISIT_BOOKED', 'CONVERTED')),
                       count(*) filter (where status = 'CONVERTED')
                from leads where created_at >= :from and created_at < :to %s
                group by source order by leads desc, source limit 12
                """.formatted(mine), p,
                (rs, i) -> new SourceRow(rs.getString(1), rs.getLong(2), rs.getLong(3), rs.getLong(4)));
    }

    private Timestamp at(LocalDate day) {
        return Timestamp.from(day.atStartOfDay(app.timezone()).toInstant());
    }
}
