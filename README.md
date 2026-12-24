# moodbook — conception livre

Application web (HTML, CSS, JavaScript, sans installation) pour préparer des livres photo :
chemin de fer par planches, événements, mises en page, définition des photos par bloc,
rédaction des textes avec relecture, et Atelier de mise en page.

Adresse : https://gardy-doob.github.io/conception-livres/

## Utilisation
- Les livres sont enregistrés dans le navigateur et, une fois connecté, dans l'espace en ligne (Supabase).
- Les photos sont lues directement sur l'ordinateur (dossiers choisis par livre) et ne sont jamais envoyées en ligne.

## Conception puis Création
- La Conception (événements, chemin de fer) se clôture : le nombre de pages et l'ordre des planches sont alors figés. Toute personne qui peut modifier le livre peut la rouvrir.
- Après la clôture, la mise en page d'une page se change encore, dans l'Atelier.
- Les mises en page se créent dans l'Atelier (« Enregistrer comme mise en page »).
- Les livres autrefois reliés à un document extérieur ont été repris une fois pour toutes : leurs pages, photos et textes sont dans le livre (`origin`). Plus aucune synchronisation.
- Interface sombre par défaut ; réglage clair ou sombre dans « Mon profil », gardé sur l'appareil.

## Comptes
- Base : lancer aussi `supabase-profils.sql` (profils : nom affiché, couleur, interface expert ou simple, rôle d'administrateur). L'administrateur est désigné dans la table `profiles` (colonne `is_admin`), plus par une adresse écrite dans le code.
- Connexion par Face ID, Touch ID, Windows Hello ou clé de sécurité (clés d'accès) : à activer dans Supabase › Authentication › Passkeys, avec l'identifiant `gardy-doob.github.io` et l'origine `https://gardy-doob.github.io`. La bibliothèque Supabase est fournie avec le site (`vendor/`).

## Atelier

Nouvel éditeur de pages, ouvert depuis le groupe « Création » d'un livre (comptes administrateurs seulement pour l'instant) : `atelier.js` et `atelier.css`.

- Interface sombre, planches empilées que l'on parcourt au défilement, table de montage autour des pages.
- Trois outils : sélection, texte, main. Une barre de réglages fixe en haut, un seul panneau à droite (Pages, Photos, Calques, Texte).
- Un bloc (contenant) et sa photo (contenu) se règlent séparément : double-clic sur une photo pour la cadrer dans son bloc.
- Échange de deux photos en glissant la pastille centrale d'un bloc sur un autre ; changement de mise en page d'une page avec animation.
- Miroir horizontal et vertical ; les textes s'écrivent sur la page comme dans la Rédaction.
- Les planches partent de la conception (mises en page, photos placées, textes). Une planche devient autonome à sa première modification et s'enregistre alors dans le livre (`atelier`).
