package com.xtrabbf.premium.site;

import com.xtrabbf.premium.activities.ActivityService;
import com.xtrabbf.premium.activities.ActivityService.ActivityView;
import com.xtrabbf.premium.coaches.CoachService;
import com.xtrabbf.premium.coaches.CoachService.CoachView;
import com.xtrabbf.premium.faqs.FaqService;
import com.xtrabbf.premium.faqs.FaqService.FaqView;
import com.xtrabbf.premium.gallery.GalleryImageService;
import com.xtrabbf.premium.gallery.GalleryImageService.GalleryImageView;
import com.xtrabbf.premium.memberships.MembershipPlanService;
import com.xtrabbf.premium.memberships.MembershipPlanService.MembershipPlanView;
import com.xtrabbf.premium.schedule.ClassSessionService;
import com.xtrabbf.premium.schedule.ClassSessionService.ClassSessionView;
import com.xtrabbf.premium.settings.SettingsService;
import com.xtrabbf.premium.settings.SettingsService.PublicSettings;
import com.xtrabbf.premium.testimonials.TestimonialService;
import com.xtrabbf.premium.testimonials.TestimonialService.TestimonialView;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Everything the public website reads. Only published content and verified settings go through here. */
@RestController
@RequestMapping("/api/public")
@RequiredArgsConstructor
public class PublicSiteController {

    private final SettingsService settings;
    private final ActivityService activities;
    private final CoachService coaches;
    private final ClassSessionService schedule;
    private final MembershipPlanService memberships;
    private final GalleryImageService gallery;
    private final TestimonialService testimonials;
    private final FaqService faqs;

    @GetMapping("/site-settings")
    PublicSettings siteSettings() {
        return settings.publicSettings();
    }

    @GetMapping("/activities")
    List<ActivityView> activities() {
        return activities.published();
    }

    @GetMapping("/coaches")
    List<CoachView> coaches() {
        return coaches.published();
    }

    @GetMapping("/schedule")
    List<ClassSessionView> schedule() {
        return schedule.published();
    }

    @GetMapping("/memberships")
    List<MembershipPlanView> memberships() {
        return memberships.published();
    }

    @GetMapping("/gallery")
    List<GalleryImageView> gallery() {
        return gallery.published();
    }

    @GetMapping("/testimonials")
    List<TestimonialView> testimonials() {
        return testimonials.published();
    }

    @GetMapping("/faqs")
    List<FaqView> faqs() {
        return faqs.published();
    }
}
