-- Sample data for presentations. Names, numbers and results are fictitious and flagged is_demo = true.
insert into campaigns (id, name, source, medium, identifier, active) values
('d0000000-0000-4000-8000-000000000001', 'Démo : annonce Instagram', 'instagram', 'paid_social', 'demo-instagram', true),
('d0000000-0000-4000-8000-000000000002', 'Démo : QR code vitrine', 'qr', 'offline', 'demo-vitrine', true);

with s as (
    select n,
           -- more requests in recent weeks, spread over 90 days and opening hours
           now() - make_interval(days => (power(n / 64.0, 1.5) * 88)::int, hours => (n * 7) % 11, mins => (n * 13) % 60) as created
    from generate_series(1, 64) n
), d as (
    select n, created,
           case when n <= 9 then 'NEW'
                else (array['CONTACTED', 'INTERESTED', 'CONVERTED', 'LOST', 'VISIT_BOOKED', 'CONTACTED', 'CONVERTED', 'INTERESTED', 'LOST', 'CONTACTED'])[n % 10 + 1] end as status,
           (array['instagram', 'google', 'direct', 'instagram', 'facebook', 'google', 'qr', 'instagram'])[n % 8 + 1] as source
    from s
)
insert into leads (id, full_name, phone_number, request_type, fitness_objective, preferred_membership_duration, message,
                   status, campaign_id, source, medium, campaign_name, landing_page, consent_given, consent_timestamp,
                   consent_version, is_demo, last_interaction_at, created_at, updated_at)
select gen_random_uuid(), 'Prospect démo ' || lpad(n::text, 2, '0'), '+216200000' || lpad(n::text, 2, '0'), 'LAUNCH_OFFER',
       (array['MUSCLE_GAIN', 'WEIGHT_LOSS', 'FITNESS', 'ENDURANCE', 'WELLBEING', null])[n % 6 + 1],
       (array['TWELVE_MONTHS', 'THREE_MONTHS', 'UNDECIDED', 'SIX_MONTHS', 'ONE_MONTH'])[n % 5 + 1],
       case when n % 7 = 0 then 'Donnée de démonstration : message laissé par le visiteur.' end,
       status,
       case source when 'instagram' then 'd0000000-0000-4000-8000-000000000001'::uuid
                   when 'qr' then 'd0000000-0000-4000-8000-000000000002'::uuid end,
       source,
       case source when 'instagram' then 'paid_social' when 'google' then 'organic' when 'facebook' then 'social' when 'qr' then 'offline' end,
       case source when 'instagram' then 'demo-instagram' when 'qr' then 'demo-vitrine' end,
       '/', true, created, '2026-12', true,
       case when status <> 'NEW' then least(created + interval '1 day' * (1 + n % 4), now() - interval '1 hour') end, created, created
from d;

insert into lead_activities (id, lead_id, activity_type, description, created_at)
select gen_random_uuid(), id, 'CREATED', message, created_at from leads where is_demo;
insert into lead_status_history (id, lead_id, new_status, changed_at)
select gen_random_uuid(), id, 'NEW', created_at from leads where is_demo;
insert into lead_status_history (id, lead_id, previous_status, new_status, changed_at)
select gen_random_uuid(), id, 'NEW', status, last_interaction_at from leads where is_demo and status <> 'NEW';
insert into lead_activities (id, lead_id, activity_type, previous_status, new_status, created_at)
select gen_random_uuid(), id, 'STATUS_CHANGED', 'NEW', status, last_interaction_at from leads where is_demo and status <> 'NEW';

insert into follow_ups (id, lead_id, scheduled_at, note)
select gen_random_uuid(), id,
       date_trunc('hour', now()) + make_interval(days => (row_number() over (order by phone_number))::int - 4, hours => 2),
       'Démonstration : rappeler pour proposer une visite.'
from leads where is_demo and status in ('CONTACTED', 'INTERESTED', 'VISIT_BOOKED') order by phone_number limit 12;

-- Published for the presentation only; the site says "Maquette" in demo mode.
update activities set published = true;
update gallery_images set published = true;
update faqs set published = true where answer is not null;
