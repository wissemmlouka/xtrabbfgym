document.addEventListener('click', (e) => {
  if (e.target.closest('.danger') && !confirm('Supprimer définitivement cette préinscription ?')) e.preventDefault();
});
