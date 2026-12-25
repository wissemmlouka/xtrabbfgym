-- Gallery: large photographs replace the small project renderings, which stay in the project journal.
-- Only pictures still at their default change: what management chose is kept.
update gallery_images g set image_url = n.image, title = n.title, caption = n.caption, alt_text = n.alt_text
from (values
    ('/images/projet-plateau', '/images/espace-plateau', 'Le plateau', 'Le cœur de la séance : charges, machines et cardio.', 'Salle de musculation au plafond de bois, traversée par la lumière du jour'),
    ('/images/projet-accueil', '/images/espace-vestiaires', 'Les vestiaires', 'Se changer, souffler, repartir.', 'Vestiaire aux casiers noirs, avec un banc de bois sous une lumière chaude'),
    ('/images/projet-vestiaires', '/images/espace-douches', 'Les douches', 'Quelques minutes pour redescendre.', 'Douche en marbre sombre soulignée d’une ligne de lumière'),
    ('/images/projet-sanitaires', '/images/espace-vasques', 'Les vasques', 'Un miroir, un peu d’eau, et la journée reprend.', 'Deux vasques sur un plan de pierre sombre, éclairées par le haut')) n(old, image, title, caption, alt_text)
where g.image_url = n.old;
update activities set image_url = '/images/musculation' where image_url in ('/images/projet-plateau', '/images/projet-accueil', '/images/projet-vestiaires', '/images/projet-sanitaires', '/images/club-origine');
update site_settings set setting_value = null
where setting_key in ('hero_image', 'club_image', 'closing_image')
  and setting_value in ('/images/projet-plateau', '/images/projet-accueil', '/images/projet-vestiaires', '/images/projet-sanitaires', '/images/club-origine');
