package com.xtrabbf.premium.schedule;

import com.xtrabbf.premium.common.content.ContentController;
import com.xtrabbf.premium.schedule.ClassSessionService.ClassSessionInput;
import com.xtrabbf.premium.schedule.ClassSessionService.ClassSessionView;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin/content/schedule")
public class ClassSessionController extends ContentController<ClassSessionInput, ClassSessionView> {

    ClassSessionController(ClassSessionService service) {
        super(service);
    }
}
