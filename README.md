# VivaSkin Ayiti — guide de mise en ligne

## 1. Aperçu et fichiers

Décompresser le ZIP. Le dossier contenant vercel.json est la racine du projet. Avec Node.js 22, ouvrir un terminal à cette racine.

```sh
node build.js
node --test tests/shop.test.js
node preview.js
```

Ouvrir http://127.0.0.1:4173 et arrêter avec Ctrl+C. L’aperçu local désactive les paiements. Utiliser un serveur HTTP, les liens démarrent à la racine.

- catalog.json contient le compte Instagram, les deux prix en gourdes par flacon, les textes et l’ordre des photos. Modifier ici puis relancer node build.js. Utiliser uniquement du contenu éditorial de confiance. Ne pas mettre de secret dans le catalogue.
- build.js crée les cinq pages et le catalogue public. Le rendu utilise HTML, CSS et JavaScript, sans framework ni dépendance npm.
- public/assets contient le logo, Montserrat 500 et 700 avec licence, les 13 photos web et les miniatures. Le visuel duo.jpg est une composition IA dont les mentions doivent etre comparees aux flacons avant publication. Les mots en italique utilisent Georgia en rappel du logo.
- public/shop.js gère panier local, vues agrandies et contact. Le formulaire prépare une demande que le client colle sur Instagram. Aucun message automatique. Vérifier @vivaskinayiti et les conditions de livraison avant publication.
- api/moncash.js assure la création et la vérification des commandes. Le fichier reconcile.js reste un outil local réservé à l’exploitant.

## 2. Hébergement sur Vercel

Créer un projet à partir du contenu décompressé dans un dépôt privé, ou exécuter la commande suivante dans le dossier racine avec npm. Effectuer la première publication en prévisualisation.

```sh
npx vercel
```

Choisir Other, Node.js 22, commande node build.js et sortie public. Le dossier api doit rester à la racine. Ne pas envoyer uniquement public. Vérifier les cinq pages avec leur URL directe et /api/moncash qui doit renvoyer enabled false sans configuration. Pour la production, après les contrôles, utiliser le tableau de bord ou npx vercel --prod. Conserver le précédent déploiement pour pouvoir le restaurer.

## 3. Activer MonCash

Aucune clé réelle n’est livrée. Le panier et les demandes Instagram fonctionnent sans clé. Le bouton MonCash ouvre le formulaire de paiement sur le domaine configuré quand les paramètres sont présents, ce qui ne prouve pas encore leur validité.

1. Prévoir un domaine de test HTTPS stable, un compte marchand MonCash de test et une base Redis Upstash dédiée. Utiliser des ressources et identifiants distincts pour la production. Vérifier les coûts et les droits d’accès.
2. Dans les variables d’environnement du projet Vercel, définir les six noms de .env.example. SITE_URL doit être l’origine exacte (https et nom de domaine, aucun chemin ni barre finale). MONCASH_MODE=sandbox. Prendre MONCASH_CLIENT_ID et MONCASH_CLIENT_SECRET dans le portail marchand. Copier l’URL REST HTTPS de la base et son jeton REST d’écriture dans UPSTASH_REDIS_REST_URL et UPSTASH_REDIS_REST_TOKEN. Jamais dans public, les captures ou les fichiers envoyés au client. Redéployer.
3. Renseigner l’URL de retour du portail MonCash avec https://votre-domaine.ht/?retour=moncash en remplaçant le domaine. Le site accepte aussi le paramètre transactionId. Le serveur vérifie le paiement par la référence de commande conservée dans la session du navigateur. Aucun montant du navigateur ne fait foi. Aucun code PIN ne doit être saisi sur VivaSkin.
4. Tester un achat, un refus, une annulation, un retour interrompu et un rafraîchissement. Vérifier le nom du marchand, les références, l’encaissement et le coût en HTG dans le portail et la base. Si le portail impose une URL de notification, ne pas réutiliser l’URL de retour comme webhook. Cette version utilise le retour navigateur et le rapprochement manuel, sans webhook.
5. Après validation du compte de production et des tests, remplacer les accès par ceux de production, régler SITE_URL sur le domaine final, configurer le retour correspondant et passer MONCASH_MODE à live. Pour couper les paiements, choisir off et redéployer.

## 4. Traiter les commandes

Le prix de chaque produit est 3 000 HTG par flacon. La remise, le stock et les frais de livraison restent à confirmer directement, hors panier. Le client atteste cet accord avant paiement. Pas de réservation automatique de stock. Limite de 20 par référence, devis en gros par Instagram.

Consulter la console privée Upstash, clés viva:sandbox: ou viva:live: suivies de la référence de 32 caractères. Chaque enregistrement contient panier, total, nom, commune, téléphone et état pending ou paid. Ne jamais expédier sur la seule base d’une capture. Vérifier aussi la transaction dans le portail MonCash. Ne pas expédier deux fois la même référence. Tenir le suivi de préparation séparément.

Si un client ne revient pas sur le site, la commande peut rester pending malgré un débit. Vérifier régulièrement les transactions en attente. Sur le poste privé de gestion, créer un fichier .env non partagé avec les six paramètres correspondant au bon environnement et utiliser la référence de la base à la place de REFERENCE.

```sh
node --env-file=.env reconcile.js REFERENCE
```

Le script consulte MonCash sans déclencher de débit. En cas de doute, rapprocher manuellement les informations avant toute nouvelle demande de paiement.

## 5. Contrôles avant lancement

- Vérifier les coordonnées commerciales, les autorisations des visuels, les mentions obligatoires, la politique de confidentialité, la livraison, les retours et la conservation des données avec la marque. Les visuels générés doivent être comparés aux emballages physiques. Aucune posologie inventée.
- Les commandes expirent après 90 jours dans Redis. Adapter cette durée aux besoins réels, y compris le texte du formulaire. Protéger les accès à Vercel, Redis et MonCash par MFA et limiter les collaborateurs. Vérifier les sauvegardes et les coûts. La seule donnée persistante du panier sur l’appareil est la quantité par produit. La session conserve également la référence en cours.
- vercel.json définit CSP, HSTS, restrictions de permissions, anti-iframe et nosniff. Les ressources sont locales. Le serveur vérifie origine, type de requête, quantités, coordonnées et prix, avec une limite de requêtes. Vérifier les en-têtes avec le domaine final. Les protections ne remplacent pas un audit indépendant.
- Tests locaux réalisés avec une simulation de MonCash et de Redis. Pas de débit, de déploiement ni de validation par le prestataire. Tester sur appareils réels et avec vos propres identifiants de test avant ouverture.

## Documentation

- https://vercel.com/docs/functions/runtimes/node-js
- https://vercel.com/docs/project-configuration
- https://upstash.com/docs/redis/features/restapi
- https://sandbox.moncashbutton.digicelgroup.com/
- https://ciat.gouv.ht/sites/default/files/appels/appel_6a6a03ed8f5eb.pdf
