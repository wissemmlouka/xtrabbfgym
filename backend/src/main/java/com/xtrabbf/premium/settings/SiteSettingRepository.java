package com.xtrabbf.premium.settings;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface SiteSettingRepository extends JpaRepository<SiteSetting, String> {

    List<SiteSetting> findAllByOrderByGroupAscSortOrderAsc();

    List<SiteSetting> findByPublicSettingTrue();
}
