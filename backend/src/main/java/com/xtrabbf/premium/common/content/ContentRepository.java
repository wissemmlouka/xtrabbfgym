package com.xtrabbf.premium.common.content;

import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.repository.NoRepositoryBean;

@NoRepositoryBean
public interface ContentRepository<E extends ContentEntity> extends JpaRepository<E, UUID> {

    List<E> findAllByOrderBySortOrderAscCreatedAtAsc();

    List<E> findByPublishedTrueOrderBySortOrderAscCreatedAtAsc();
}
