package com.xtrabbf.premium.campaigns;

import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface CampaignRepository extends JpaRepository<Campaign, UUID> {

    /** Exact source and medium first; otherwise any active campaign with the same identifier. */
    @Query("""
            select c from Campaign c where c.active = true and lower(c.identifier) = lower(:identifier)
            order by case when lower(c.source) = lower(:source) then 0 else 1 end,
                     case when lower(c.medium) = lower(cast(:medium as string)) then 0 else 1 end, c.createdAt""")
    List<Campaign> findMatching(String identifier, String source, String medium);
}
