-- Content of the redesigned V0. Only rows still holding the previous default change: what management wrote is kept.
update site_settings s set setting_value = n.new
from (values
    ('cta_pre_launch', 'Recevoir l’offre de lancement', 'Recevoir les informations d’ouverture'),
    ('closing_cta', 'Rejoindre la liste de lancement', 'Recevoir les informations d’ouverture'),
    ('hero_text', 'Découvrez une nouvelle expérience fitness%', 'Après Cité El Khadhra, XTRA BBF prépare son club Premium à La Marsa. Découvrez le projet et soyez prévenu de l’ouverture.'),
    ('club_title', 'Une nouvelle vision du fitness.', 'De Cité El Khadhra à La Marsa.'),
    ('consent_version', '2026-12', '2026-12-25'),
    ('club_text', 'On progresse mieux dans un lieu%', E'XTRA BBF commence en 2019, à Cité El Khadhra. C’est là que la communauté s’est construite, une séance après l’autre.\n\nLa Marsa ouvre le deuxième chapitre. Le club Premium garde la même exigence à l’entraînement et prend sa propre identité : ses matières, sa lumière, ses volumes.\n\nDeux adresses, une seule maison. Cité El Khadhra est le club d’origine. La Marsa en sera la version Premium.'),
    ('closing_title', 'Votre prochain niveau commence ici.', 'La prochaine étape se prépare maintenant.'),
    ('closing_text', 'Rejoignez la communauté XTRA BBF Premium%', 'Date d’ouverture, tarifs, programme : dites-nous ce qui vous intéresse.')) n(key, old, new)
where s.setting_key = n.key and s.setting_value like n.old;

update site_settings set label = 'Fin de page : bouton (avant l’ouverture)', help_text = 'N’annoncez une offre que si elle existe.'
where setting_key in ('closing_cta');
update site_settings set help_text = 'N’annoncez une offre que si elle existe.' where setting_key = 'cta_pre_launch';
update site_settings set help_text = 'Une photo choisie ici remplace la photo du premier club.' where setting_key = 'club_image';

-- Activities: the names used by the club, the "targeted" family, and strength as a goal of its own.
update activities a set name = n.name, category = n.category, objectives = n.objectives::varchar[], description = n.description
from (values
    ('Musculation', 'Musculation', 'STRENGTH', '{MUSCLE_GAIN,STRENGTH,FITNESS}', 'Charges libres et machines guidées, pour construire du muscle et gagner en force à votre rythme.'),
    ('Circuit training', 'Circuit Training', 'GROUP', '{WEIGHT_LOSS,ENDURANCE,FITNESS}', 'Des ateliers enchaînés qui sollicitent tout le corps, avec peu de repos entre deux exercices.'),
    ('TRX', 'TRX', 'STRENGTH', '{MUSCLE_GAIN,STRENGTH,FITNESS}', 'Un entraînement en suspension qui utilise le poids du corps pour développer force et gainage.'),
    ('CAF', 'C.A.F.', 'TARGETED', '{FITNESS,WEIGHT_LOSS}', 'Cuisses, abdominaux, fessiers : un cours ciblé sur le bas du corps et la sangle abdominale.'),
    ('Abdos', '100% Abdos', 'TARGETED', '{FITNESS,STRENGTH}', 'Une séance courte consacrée au gainage et à la sangle abdominale.')) n(old, name, category, objectives, description)
where a.name = n.old and a.image_url like '/images/%';

-- Gallery: the renderings the club has published replace photographs of other gyms.
update gallery_images g set image_url = n.image, title = n.title, caption = n.caption, alt_text = n.alt_text, sort_order = n.sort_order
from (values
    ('/images/espace-force', '/images/projet-plateau', 'Le plateau', 'Un plateau ouvert, un sol sombre, des lignes de lumière au plafond.', 'Visuel de projet : plateau de musculation avec rangée d’haltères, banc et machines sous des lignes de lumière dorées', 10),
    ('/images/espace-halteres', '/images/projet-accueil', 'L’accueil', 'Un comptoir clair, éclairé par le bas, face à l’entrée.', 'Visuel de projet : comptoir d’accueil en pierre claire souligné de lumière, devant un mur sombre', 20),
    ('/images/espace-cardio', '/images/projet-vestiaires', 'Les vestiaires', 'Des casiers sombres et une lumière chaude.', 'Visuel de projet : rangée de casiers sombres sous un éclairage doré', 30),
    ('/images/espace-libre', '/images/projet-sanitaires', 'Les sanitaires', 'Une vasque longue et des miroirs rétroéclairés.', 'Visuel de projet : vasque et miroirs entourés de lumière dans une pièce aux murs sombres', 40)) n(old, image, title, caption, alt_text, sort_order)
where g.image_url = n.old;
delete from gallery_images where image_url = '/images/espace-cours';

update site_settings set setting_value = null
where setting_key in ('hero_image', 'club_image', 'closing_image') and (setting_value like '/images/espace-%' or setting_value = '/images/club');
update activities set image_url = '/images/musculation' where image_url like '/images/espace-%' or image_url = '/images/club';

-- FAQ: no answer claims an offer, or a form that reaches the team. New answers stay drafts until management publishes them.
update faqs f set question = n.question, answer = n.answer
from (values
    ('Comment recevoir les offres de lancement ?', 'Comment recevoir les informations d’ouverture ?', 'Sur Instagram, @xtrabbfgympremium, ou auprès de l’équipe sur WhatsApp. C’est gratuit et sans engagement.'),
    ('Comment contacter l’équipe ?', 'Comment contacter l’équipe ?', 'Par WhatsApp, par téléphone ou par e-mail. La ligne est partagée avec le club de Cité El Khadhra.')) n(old, question, answer)
where f.question = n.old;
update faqs f set answer = n.answer
from (values
    ('Quelle est la date d’ouverture ?', 'Elle n’est pas encore annoncée. Elle sera publiée ici et sur Instagram, @xtrabbfgympremium, dès qu’elle sera fixée.'),
    ('Quels sont les horaires ?', 'Les horaires prévus sont du lundi au vendredi de 6 h à 23 h, le samedi et le dimanche de 7 h à 18 h. Le club les confirmera avant l’ouverture.'),
    ('Quels types d’abonnements seront disponibles ?', 'Quatre durées sont présentées : 1, 3, 6 et 12 mois. Les tarifs de La Marsa ne sont pas encore publiés.'),
    ('Quelles activités seront proposées ?', 'Le programme de La Marsa sera annoncé avant l’ouverture. Les disciplines présentées sur ce site sont celles de Cité El Khadhra.')) n(question, answer)
where f.question = n.question and f.answer is null;
insert into faqs (id, question, answer, published, sort_order) values
(gen_random_uuid(), 'Faut-il déjà être sportif pour commencer ?', 'Non. Reprendre en douceur est un objectif comme un autre, et aucun niveau n’est demandé pour nous écrire.', false, 15),
(gen_random_uuid(), 'Quel est le lien avec le club de Cité El Khadhra ?', 'C’est la même maison. XTRA BBF a ouvert son premier club à Cité El Khadhra en 2019. Le club Premium de La Marsa est son deuxième chapitre.', false, 90);
