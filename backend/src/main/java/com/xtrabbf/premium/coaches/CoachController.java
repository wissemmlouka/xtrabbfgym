package com.xtrabbf.premium.coaches;

import com.xtrabbf.premium.coaches.CoachService.CoachInput;
import com.xtrabbf.premium.coaches.CoachService.CoachView;
import com.xtrabbf.premium.common.content.ContentController;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin/content/coaches")
public class CoachController extends ContentController<CoachInput, CoachView> {

    CoachController(CoachService service) {
        super(service);
    }
}
