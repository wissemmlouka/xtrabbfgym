package com.xtrabbf.premium.testimonials;

import com.xtrabbf.premium.common.content.ContentController;
import com.xtrabbf.premium.testimonials.TestimonialService.TestimonialInput;
import com.xtrabbf.premium.testimonials.TestimonialService.TestimonialView;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin/content/testimonials")
public class TestimonialController extends ContentController<TestimonialInput, TestimonialView> {

    TestimonialController(TestimonialService service) {
        super(service);
    }
}
