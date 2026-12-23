package com.xtrabbf.premium.memberships;

import com.xtrabbf.premium.common.content.ContentController;
import com.xtrabbf.premium.memberships.MembershipPlanService.MembershipPlanInput;
import com.xtrabbf.premium.memberships.MembershipPlanService.MembershipPlanView;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin/content/memberships")
public class MembershipPlanController extends ContentController<MembershipPlanInput, MembershipPlanView> {

    MembershipPlanController(MembershipPlanService service) {
        super(service);
    }
}
