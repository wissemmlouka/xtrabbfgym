package com.xtrabbf.premium.faqs;

import com.xtrabbf.premium.common.content.ContentController;
import com.xtrabbf.premium.faqs.FaqService.FaqInput;
import com.xtrabbf.premium.faqs.FaqService.FaqView;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin/content/faqs")
public class FaqController extends ContentController<FaqInput, FaqView> {

    FaqController(FaqService service) {
        super(service);
    }
}
