package com.xtrabbf.premium.settings;

import com.xtrabbf.premium.auth.CurrentUser;
import com.xtrabbf.premium.settings.SettingsService.SettingView;
import java.util.List;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin/settings")
@PreAuthorize("hasAuthority('SETTINGS_MANAGE')")
@RequiredArgsConstructor
public class SettingsController {

    private final SettingsService service;

    record Verification(boolean verified) {
    }

    @GetMapping
    List<SettingView> list() {
        return service.list();
    }

    @PatchMapping
    List<SettingView> update(@RequestBody Map<String, String> changes) {
        return service.update(changes);
    }

    @PutMapping("/{key}/verification")
    SettingView verify(@PathVariable String key, @RequestBody Verification body, @AuthenticationPrincipal CurrentUser me) {
        return service.verify(key, body.verified(), me);
    }
}
