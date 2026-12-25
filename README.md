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

## À plusieurs, photos en ligne, journal
- Atelier à plusieurs : chaque personne présente apparaît en haut, son curseur est visible, et chaque modification part bloc par bloc (canal temps réel par livre).
- Photos en ligne (`photos.js`) : version de travail 2 000 px et vignette 400 px préparées dans le navigateur, rangées dans le stockage Supabase (dossier par compte), inscrites dans la table `photos`.
- Dépôt par un tiers : « Inviter à déposer » crée un lien valable 48 h (`depot.html#t=…`, table `invites`). La fonction `depot` vérifie le jeton et range les photos ; aucun compte n'est demandé.
- Journal (`journal.js`, `#journal`) : entrées datées avec voyage, lieu, note et photos (table `journal`).
- Téléphone et tablette : dans l'Atelier, un doigt fait défiler ou déplace le bloc sélectionné, deux doigts zooment ; le panneau passe en bas.

## Hors ligne, HEIC, application de bureau
- Hors ligne : `sw.js` garde les fichiers du site et les photos déjà vues ; sans réseau, on travaille sur la copie de l'appareil et les modifications partent au retour de la connexion.
- HEIC : décodé dans le navigateur par libheif (`vendor/heic-to-1.6.7.js`, licence LGPL-3.0, chargé seulement quand il sert), puis envoyé en JPEG.
- Arrivée en cours de route dans l'Atelier : la personne déjà présente envoie ses planches à celle qui arrive.
- Application de bureau : `desktop/` (Rust, Tauri 2). Compilée pour Mac par le flux « Application de bureau (macOS) », publiée dans la version `app-latest`.

## Modules, composition, vue simple, export
- Modules du livre de voyage (`modules.js`, repris du POC) : tampons, billet, météo, chiffres, stickers, QR code, sommaire, lieux, cartes (MapLibre + OpenFreeMap, chargés seulement si le livre a des cartes). Panneau « Extras » pour en ajouter et les régler.
- « Autre composition » : redispose les photos et les textes d'une planche (découpe guidée par le format des photos).
- Livres en planches doubles : ajout et suppression de doubles pages depuis l'Atelier.
- Vue simple (profil « simple », ou bouton « Vue simple ») : gros boutons, pas de mesures ni de calques.
- Création guidée (`guide.js`) et « En faire un livre » depuis le journal : un chapitre par étape ou par entrée.
- Définition des photos : pastille sur les blocs sous 200 points par pouce, décompte dans le panneau Pages.
- Fusion bloc par bloc : chaque bloc porte l'heure de sa dernière modification ; deux versions d'une page se fusionnent (retour du hors-ligne, arrivée d'une version en ligne pendant qu'on travaille).
- Export (`idml.js`) : archive contenant le fichier IDML, le dossier Links et un LISEZ-MOI.

## Mise à jour de la page, menus, ajustement du texte
- La page vérifie seule qu'elle est à jour (au retour sur l'onglet, puis toutes les dix minutes) : elle se recharge si rien n'est en cours, sinon un bandeau le propose. Chaque livre enregistré porte la version de l'application (`av`) ; une page plus ancienne que le livre n'écrit plus en ligne.
- Livres en planches doubles : le nombre de pages se lit sur les planches.
- Atelier, grand écran : la planche passe sous les barres et le panneau, translucides et floutés. « + » entre deux planches pour insérer une double page.
- Titres, sous-titres et citations : le texte rétrécit pour tenir dans son bloc (case « Ajuster le texte au bloc »). L'export reprend le corps affiché.
- Cartes : plus de mention sur chaque carte ; l'Atelier propose d'ajouter la mention OpenStreetMap une fois, en dernière page.

## Bibliothèques de couvertures et de mises en page
- `library.js` (`window.MBLib`) et table Supabase `library` (`kind` : `cover` ou `layout`). Écran `#bibliotheque` : parcourir, renommer, retirer.
- Accès : les administrateurs, et les profils dont `profiles.lib` est vrai (case « Bibliothèques » dans Comptes des utilisateurs, enregistrée par la fonction `comptes`). La base applique la même règle (fonction `mb_lib()`, politiques de la table).
- Les modèles s'ajoutent depuis l'Atelier, panneau Pages : « Ajouter à la bibliothèque » (une page ou la double page), « Ajouter cette couverture à la bibliothèque » (planche de couverture, sans ses photos).
- Poser une mise en page : les photos et les textes de la page prennent place dans les blocs du modèle. Poser une couverture : le livre garde son titre, ses textes de même rôle et ses photos.

## Journal : carnets, notes, liens vers les livres
- `journal.js` : trois écrans (`#journal` les carnets, `#journal/c/<carnet>` les notes, `#journal/n/<id>` la note). Enregistrement automatique.
- Une note : titre, tâches à cocher, texte mis en forme (gras, italique, souligné, lien, titres 1 à 3 ; balises filtrées), étiquettes, favori, important, lieu, photos.
- Table `journal` : `trip` = carnet, `content` = texte mis en forme, `note` = le même sans mise en forme, `todos`, `tags`, `fav`, `important`, `links`.
- Liens : `links = [{b: livre, t: titre, p: [pages]}]` (`p` vide = tout le livre, `0` = couverture). Dans l'Atelier, onglet Journal : notes de la planche affichée, « Poser le texte », « Lier à cette planche ». Les numéros suivent quand on ajoute ou retire une double page.
