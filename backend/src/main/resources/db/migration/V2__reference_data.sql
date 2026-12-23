insert into roles (code, label) values
    ('ADMIN', 'Administrateur'),
    ('MANAGER', 'Responsable'),
    ('SALES_AGENT', 'Commercial');

insert into role_permissions (role_code, permission)
select 'ADMIN', p from unnest(array[
    'LEADS_READ_ALL', 'LEADS_ASSIGN', 'LEADS_EXPORT', 'LEADS_ERASE', 'REPORTS_VIEW',
    'CONTENT_MANAGE', 'SETTINGS_MANAGE', 'CAMPAIGNS_MANAGE', 'USERS_MANAGE', 'AUDIT_VIEW']) p;
insert into role_permissions (role_code, permission)
select 'MANAGER', p from unnest(array[
    'LEADS_READ_ALL', 'LEADS_ASSIGN', 'LEADS_EXPORT', 'REPORTS_VIEW',
    'CONTENT_MANAGE', 'SETTINGS_MANAGE', 'CAMPAIGNS_MANAGE']) p;

-- Settings. needs_verification = true: management must confirm the value before the site shows it in production.
insert into site_settings (setting_key, setting_value, value_type, setting_group, label, help_text, is_public, needs_verification, sort_order) values
('business_phase', 'PRE_LAUNCH', 'PHASE', 'business', 'Phase commerciale', 'Détermine l’appel à l’action principal et le type de demande enregistré.', true, false, 10),
('cta_pre_launch', 'Recevoir l’offre de lancement', 'TEXT', 'business', 'Bouton principal avant l’ouverture', null, true, false, 20),
('cta_opening', 'Réserver une visite', 'TEXT', 'business', 'Bouton principal à l’ouverture', null, true, false, 30),
('cta_operational', 'Devenir membre', 'TEXT', 'business', 'Bouton principal une fois le club ouvert', null, true, false, 40),
('opening_date', null, 'DATE', 'business', 'Date d’ouverture', 'Laissez vide tant que la date n’est pas officielle : le site n’affiche alors aucune date.', true, true, 50),

('hero_label', 'LA MARSA · TUNISIE', 'TEXT', 'home', 'Accueil : repère de lieu', null, true, false, 10),
('hero_title', 'La performance a une nouvelle adresse.', 'TEXT', 'home', 'Accueil : titre', null, true, false, 20),
('hero_text', 'Découvrez une nouvelle expérience fitness signée XTRA BBF. Un espace pensé pour repousser vos limites et atteindre vos objectifs.', 'LONG_TEXT', 'home', 'Accueil : texte', null, true, false, 30),
('hero_image', null, 'IMAGE', 'home', 'Accueil : photo principale', 'Sans photo, le site affiche une image d’illustration signalée comme telle.', true, false, 40),
('club_title', 'Une nouvelle vision du fitness.', 'TEXT', 'home', 'Le Club : titre', null, true, false, 50),
('club_text', E'XTRA BBF s’est construit autour d’une idée simple : on progresse mieux dans un lieu qui prend l’entraînement au sérieux.\n\nXTRA BBF Premium porte cette exigence à La Marsa, dans un nouveau club de la même maison. L’esprit reste celui d’XTRA BBF, avec un cadre repensé et une attention portée à chaque détail de votre séance.', 'LONG_TEXT', 'home', 'Le Club : texte', 'Séparez les paragraphes par une ligne vide.', true, false, 60),
('club_image', null, 'IMAGE', 'home', 'Le Club : photo', 'Sans photo, le site affiche une image d’illustration signalée comme telle.', true, false, 70),
('closing_title', 'Votre prochain niveau commence ici.', 'TEXT', 'home', 'Fin de page : titre', null, true, false, 80),
('closing_text', 'Rejoignez la communauté XTRA BBF Premium et soyez informé des prochaines actualités du club.', 'LONG_TEXT', 'home', 'Fin de page : texte', null, true, false, 90),
('closing_cta', 'Rejoindre la liste de lancement', 'TEXT', 'home', 'Fin de page : bouton (avant l’ouverture)', null, true, false, 100),
('closing_image', null, 'IMAGE', 'home', 'Fin de page : photo', 'Sans photo, le site affiche une image d’illustration signalée comme telle.', true, false, 110),

('club_name', 'XTRA BBF GYM PREMIUM', 'TEXT', 'contact', 'Nom du club', null, true, false, 10),
('address_street', 'Espace Perle Bleue, Route de Gammarth', 'TEXT', 'contact', 'Adresse', null, true, false, 20),
('address_city', 'La Marsa', 'TEXT', 'contact', 'Ville', null, true, false, 30),
('phone', '+21655755093', 'PHONE', 'contact', 'Téléphone', 'Numéro repris de l’ancien site.', true, true, 40),
('whatsapp_number', '+21655755093', 'PHONE', 'contact', 'Numéro WhatsApp', 'Numéro repris de l’ancien site.', true, true, 50),
('whatsapp_message', 'Bonjour, je souhaite obtenir des informations concernant XTRA BBF Premium à La Marsa.', 'LONG_TEXT', 'contact', 'Message WhatsApp prérempli', null, true, false, 60),
('email', 'xtrabbfgym@gmail.com', 'EMAIL', 'contact', 'E-mail', 'Adresse reprise de l’ancien site.', true, true, 70),
('opening_hours', '[{"days":[1,2,3,4,5],"opens":"06:00","closes":"23:00"},{"days":[6,7],"opens":"07:00","closes":"18:00"}]', 'HOURS', 'contact', 'Horaires d’ouverture', 'Horaires repris de l’ancien site.', true, true, 80),
('instagram_url', 'https://www.instagram.com/xtrabbfgympremium/', 'URL', 'contact', 'Instagram', 'Lien repris de l’ancien site.', true, true, 90),
('facebook_url', null, 'URL', 'contact', 'Facebook', null, true, true, 100),
('google_business_url', null, 'URL', 'contact', 'Fiche Google Business', 'Lien public de la fiche, une fois créée par le club.', true, true, 110),

('ga4_measurement_id', null, 'TEXT', 'marketing', 'Google Analytics 4 : identifiant de mesure', 'Format G-XXXXXXXXXX. Chargé uniquement si le visiteur accepte.', true, false, 10),
('meta_pixel_id', null, 'TEXT', 'marketing', 'Meta Pixel : identifiant', 'Chargé uniquement si le visiteur accepte.', true, false, 20),
('google_site_verification', null, 'TEXT', 'marketing', 'Google Search Console : code de validation', 'Contenu de la balise « google-site-verification ».', true, false, 30),
('notification_emails', null, 'EMAIL_LIST', 'marketing', 'Destinataires des alertes de nouveaux prospects', 'Séparez les adresses par des virgules.', false, false, 40),

('consent_version', '2026-12', 'TEXT', 'privacy', 'Version de la notice de confidentialité', 'Enregistrée avec chaque prospect. Changez-la quand le texte de la notice change.', true, false, 10),
('lead_retention_months', '24', 'NUMBER', 'privacy', 'Conservation des prospects (mois)', 'À faire valider par le club. Au-delà, les fiches peuvent être anonymisées depuis l’administration.', true, false, 20),
('legal_company_name', null, 'TEXT', 'privacy', 'Raison sociale de l’exploitant', 'Affichée dans les mentions légales.', true, true, 30),
('legal_registration', null, 'TEXT', 'privacy', 'Identifiant légal (RNE, matricule fiscal)', 'Affiché dans les mentions légales.', true, true, 40),
('legal_host', null, 'TEXT', 'privacy', 'Hébergeur du site', 'Affiché dans les mentions légales.', true, true, 50);

-- Drafts only (published = false): management confirms them one by one.
insert into activities (id, name, description, category, objectives, image_url, sort_order) values
(gen_random_uuid(), 'Musculation', 'Charges libres et machines guidées, pour construire du muscle et gagner en force à votre rythme.', 'STRENGTH', '{MUSCLE_GAIN,FITNESS}', '/images/halteres', 10),
(gen_random_uuid(), 'Cardio', 'Un travail d’endurance à votre allure, avant, après ou à la place de votre séance de musculation.', 'CARDIO', '{ENDURANCE,WEIGHT_LOSS}', '/images/hero', 20),
(gen_random_uuid(), 'Circuit training', 'Des ateliers enchaînés qui sollicitent tout le corps, avec peu de repos entre deux exercices.', 'GROUP', '{WEIGHT_LOSS,ENDURANCE,FITNESS}', '/images/kettlebells', 30),
(gen_random_uuid(), 'TRX', 'Un entraînement en suspension qui utilise le poids du corps pour développer force et gainage.', 'STRENGTH', '{MUSCLE_GAIN,FITNESS}', '/images/racks', 40),
(gen_random_uuid(), 'Cardio Mix', 'Un cours collectif rythmé qui alterne les intensités.', 'GROUP', '{ENDURANCE,WEIGHT_LOSS}', '/images/kettlebells', 50),
(gen_random_uuid(), 'CAF', 'Cuisses, abdominaux, fessiers : un cours ciblé sur le bas du corps et la sangle abdominale.', 'GROUP', '{FITNESS,WEIGHT_LOSS}', '/images/studio', 60),
(gen_random_uuid(), 'Abdos', 'Une séance courte consacrée au gainage et à la sangle abdominale.', 'GROUP', '{FITNESS,MUSCLE_GAIN}', '/images/studio', 70),
(gen_random_uuid(), 'Stretching', 'Mobilité, souplesse et récupération entre deux séances plus intenses.', 'MOBILITY', '{WELLBEING}', '/images/studio', 80);

insert into membership_plans (id, name, duration, sort_order) values
(gen_random_uuid(), 'Formule 1 mois', 'ONE_MONTH', 10),
(gen_random_uuid(), 'Formule 3 mois', 'THREE_MONTHS', 20),
(gen_random_uuid(), 'Formule 6 mois', 'SIX_MONTHS', 30),
(gen_random_uuid(), 'Formule 12 mois', 'TWELVE_MONTHS', 40);

insert into gallery_images (id, title, caption, alt_text, image_url, sort_order) values
(gen_random_uuid(), 'Espace musculation', 'Cages, barres et disques.', 'Cages de musculation et barres chargées devant une façade vitrée, le soir', '/images/racks', 10),
(gen_random_uuid(), 'Espace poids libres', 'Haltères alignés, prêts à l’emploi.', 'Longue rangée d’haltères sombres sous une ligne de lumière', '/images/halteres', 20),
(gen_random_uuid(), 'Entraînement fonctionnel', 'Kettlebells et espace au sol.', 'Kettlebells noires à liseré doré alignées sur un sol sombre', '/images/kettlebells', 30),
(gen_random_uuid(), 'Studio de cours collectifs', 'Un parquet, de la lumière, de la place pour bouger.', 'Studio au parquet sombre avec tapis roulés et lignes de lumière', '/images/studio', 40);

insert into faqs (id, question, answer, published, sort_order) values
(gen_random_uuid(), 'Où se situe XTRA BBF Premium ?', 'Le club se trouve à l’Espace Perle Bleue, route de Gammarth, à La Marsa.', true, 10),
(gen_random_uuid(), 'Quelle est la date d’ouverture ?', null, false, 20),
(gen_random_uuid(), 'Quels sont les horaires ?', null, false, 30),
(gen_random_uuid(), 'Quels types d’abonnements seront disponibles ?', null, false, 40),
(gen_random_uuid(), 'Peut-on visiter le club ?', null, false, 50),
(gen_random_uuid(), 'Comment recevoir les offres de lancement ?', 'Laissez votre nom et votre numéro dans le formulaire du site. L’équipe vous contactera dès que les offres seront annoncées. C’est gratuit et sans engagement.', true, 60),
(gen_random_uuid(), 'Quelles activités seront proposées ?', null, false, 70),
(gen_random_uuid(), 'Comment contacter l’équipe ?', 'Utilisez le formulaire du site : votre demande arrive directement à l’équipe, qui vous rappelle ou vous écrit.', true, 80);
