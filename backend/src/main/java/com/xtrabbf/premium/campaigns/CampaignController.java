package com.xtrabbf.premium.campaigns;

import com.xtrabbf.premium.campaigns.CampaignService.CampaignInput;
import com.xtrabbf.premium.campaigns.CampaignService.CampaignView;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin/campaigns")
@PreAuthorize("hasAuthority('CAMPAIGNS_MANAGE')")
@RequiredArgsConstructor
public class CampaignController {

    private final CampaignService service;

    @GetMapping
    List<CampaignView> list() {
        return service.list();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    CampaignView create(@Valid @RequestBody CampaignInput body) {
        return service.create(body);
    }

    @PutMapping("/{id}")
    CampaignView update(@PathVariable UUID id, @Valid @RequestBody CampaignInput body) {
        return service.update(id, body);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void delete(@PathVariable UUID id) {
        service.delete(id);
    }
}
