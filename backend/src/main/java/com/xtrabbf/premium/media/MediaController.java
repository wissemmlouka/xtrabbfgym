package com.xtrabbf.premium.media;

import com.xtrabbf.premium.auth.CurrentUser;
import com.xtrabbf.premium.media.MediaService.MediaView;
import java.io.IOException;
import java.time.Duration;
import java.util.List;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequiredArgsConstructor
public class MediaController {

    private final MediaService service;

    @GetMapping("/api/public/media/{id}")
    ResponseEntity<Resource> file(@PathVariable UUID id) {
        return ResponseEntity.ok().contentType(MediaType.IMAGE_JPEG)
                .cacheControl(CacheControl.maxAge(Duration.ofDays(365)).cachePublic().immutable())
                .body(new FileSystemResource(service.find(id)));
    }

    @GetMapping("/api/admin/media")
    @PreAuthorize("hasAnyAuthority('CONTENT_MANAGE', 'SETTINGS_MANAGE')")
    List<MediaView> list() {
        return service.list();
    }

    @PostMapping("/api/admin/media")
    @PreAuthorize("hasAnyAuthority('CONTENT_MANAGE', 'SETTINGS_MANAGE')")
    @ResponseStatus(HttpStatus.CREATED)
    MediaView upload(@RequestParam MultipartFile file, @AuthenticationPrincipal CurrentUser me) throws IOException {
        return service.store(file, me);
    }
}
