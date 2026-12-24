-- The illustration photographs changed for natural ones, under the same names: their descriptions follow.
-- Descriptions rewritten by management are kept.
update gallery_images g set alt_text = n.alt_text
from (values
    ('/images/espace-force', 'Salle de musculation sombre%', 'Une femme surveille un homme qui soulève une barre au développé couché, dans une cage de musculation'),
    ('/images/espace-halteres', 'Rangée d’haltères vue de près%', 'Haltères noirs rangés sur plusieurs niveaux, vus de près'),
    ('/images/espace-cardio', 'Rangée de tapis de course%', 'Vélos, rameur et tapis de course alignés devant de grandes baies vitrées'),
    ('/images/espace-libre', 'Grande salle avec des bancs plats%', 'Un homme soulève un kettlebell jaune au milieu d’une grande salle équipée de cages'),
    ('/images/espace-cours', 'Cinq femmes lèvent%', 'Un petit groupe enchaîne des fentes avec des haltères légers, face à un coach')) n(image, old, alt_text)
where g.image_url = n.image and g.alt_text like n.old;

update site_settings set help_text = 'Une photo choisie ici remplace la photo d’illustration de l’écran d’accueil.' where setting_key = 'hero_image';
update site_settings set help_text = 'Sans photo, le site affiche une photo d’illustration, signalée comme telle.' where setting_key = 'club_image';
