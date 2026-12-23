package com.xtrabbf.premium.gallery;

import com.xtrabbf.premium.common.content.ContentController;
import com.xtrabbf.premium.gallery.GalleryImageService.GalleryImageInput;
import com.xtrabbf.premium.gallery.GalleryImageService.GalleryImageView;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin/content/gallery")
public class GalleryImageController extends ContentController<GalleryImageInput, GalleryImageView> {

    GalleryImageController(GalleryImageService service) {
        super(service);
    }
}
