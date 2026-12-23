package com.xtrabbf.premium.activities;

import com.xtrabbf.premium.activities.ActivityService.ActivityInput;
import com.xtrabbf.premium.activities.ActivityService.ActivityView;
import com.xtrabbf.premium.common.content.ContentController;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin/content/activities")
public class ActivityController extends ContentController<ActivityInput, ActivityView> {

    ActivityController(ActivityService service) {
        super(service);
    }
}
