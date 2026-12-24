-- Real, licensed photographs replace the first computer-made pictures (sources: documentation/photos.md).
-- Only rows that still point at an old bundled picture change: anything management chose itself is kept.
update activities a set image_url = '/images/' || n.image
from (values
    ('Musculation', 'musculation'), ('Cardio', 'cardio'), ('Circuit training', 'circuit'), ('TRX', 'trx'),
    ('Cardio Mix', 'cardio-mix'), ('CAF', 'caf'), ('Abdos', 'abdos'), ('Stretching', 'stretching')) n(name, image)
where a.name = n.name and a.image_url in ('/images/halteres', '/images/hero', '/images/kettlebells', '/images/racks', '/images/studio');

update gallery_images g set image_url = '/images/' || n.image, title = n.title, caption = n.caption, alt_text = n.alt_text
from (values
    ('/images/racks', 'espace-force', 'Espace musculation', 'Bancs, haltères et machines guidées.', 'Salle de musculation sombre : bancs inclinés face à une longue rangée d’haltères et un mur de miroirs'),
    ('/images/halteres', 'espace-halteres', 'Espace poids libres', 'Haltères alignés, prêts à l’emploi.', 'Rangée d’haltères vue de près, une personne s’entraîne au fond de la salle'),
    ('/images/kettlebells', 'espace-libre', 'Entraînement fonctionnel', 'De l’espace pour bouger et enchaîner.', 'Grande salle avec des bancs plats, des cages et des accessoires sous une charpente vitrée'),
    ('/images/studio', 'espace-cours', 'Cours collectifs', 'Un groupe, un même rythme.', 'Cinq femmes lèvent des haltères légers ensemble dans une salle lumineuse')) n(old, image, title, caption, alt_text)
where g.image_url = n.old;

insert into gallery_images (id, title, caption, alt_text, image_url, published, sort_order)
select gen_random_uuid(), 'Espace cardio', 'Tapis de course et vélos.', 'Rangée de tapis de course dans une salle au parquet sombre et à la lumière tamisée', '/images/espace-cardio', published, 25
from gallery_images where image_url = '/images/espace-halteres' limit 1;

-- Whatever else still used an old picture.
update activities set image_url = '/images/musculation' where image_url in ('/images/halteres', '/images/hero', '/images/hero-portrait', '/images/kettlebells', '/images/racks', '/images/studio', '/images/barre');
update gallery_images set image_url = '/images/espace-force' where image_url in ('/images/hero', '/images/hero-portrait', '/images/barre');
update site_settings set setting_value = null
where setting_key in ('hero_image', 'club_image', 'closing_image')
  and setting_value in ('/images/halteres', '/images/hero', '/images/hero-portrait', '/images/kettlebells', '/images/racks', '/images/studio', '/images/barre');

insert into site_settings (setting_key, setting_value, value_type, setting_group, label, help_text, is_public, needs_verification, sort_order) values
('club_since', '2019', 'TEXT', 'home', 'Année de création du premier club', 'Reprise du site actuel. Une fois confirmée avec le lieu, elle affiche l’histoire du club et les vidéos du premier club.', true, true, 72),
('first_club_place', 'Cité El Khadhra', 'TEXT', 'home', 'Lieu du premier club', 'Repris du site actuel.', true, true, 74);

update site_settings set help_text = 'Une photo choisie ici remplace l’athlète et les grandes lettres.' where setting_key = 'hero_image';
update site_settings set help_text = 'Sans photo, le site affiche le visuel du projet, signalé comme tel.' where setting_key = 'club_image';
update site_settings
set setting_value = E'On progresse mieux dans un lieu qui prend l’entraînement au sérieux.\n\nXTRA BBF Premium apporte cette exigence à La Marsa : le même esprit de club, dans un nouveau lieu où chaque détail sert votre séance.'
where setting_key = 'club_text' and setting_value like 'XTRA BBF s’est construit autour d’une idée simple%';
