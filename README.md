# Slot Machine UI

Ce dépôt contient un projet React (Vite) implémentant un écran de machine à sous à cinq rouleaux destiné à être exécuté en plein écran (1920×1080) sur un Raspberry Pi équipé de Chromium en mode kiosque.  Les exigences fonctionnelles et techniques décrites dans le cahier des charges sont respectées : machine à états explicite, internationalisation, animations fluides (≥ 30 fps), gestion du crédit, des verrous de rouleaux et panneau de débogage.

## Structure du projet

```text
slot_ui/
├── public/             # Fichiers publics, dont index.html
├── src/
│   ├── components/     # Composants React réutilisables (Reels, HUD, LedStripPreview…)
│   ├── state/          # Machine à états et logique de spin
│   ├── styles/         # Styles globaux
│   ├── i18n/           # Fichiers de traduction fr/en
│   ├── App.tsx         # Composant racine
│   └── main.tsx        # Point d’entrée Vite
├── scripts/
│   └── deploy.sh       # Script de déploiement sur le Pi
├── package.json        # Dépendances et scripts npm
├── tsconfig.json       # Configuration TypeScript
└── vite.config.ts      # Configuration Vite
```

## Installation et compilation

Sur votre machine de développement (Mac) :

1. Installez Node.js (>= 18) et npm si ce n’est pas déjà fait.
2. Ouvrez un terminal et placez‑vous à la racine du projet (`slot_ui`).
3. Installez les dépendances :

   ```bash
   npm install
   # ou npm ci pour une installation reproductible
   ```

4. Lancez une compilation de production :

   ```bash
   npm run build
   ```

   Le résultat est généré dans le dossier `dist/`.

### Tests en local

Vous pouvez tester l’application en local dans un navigateur de bureau :

```bash
npm run dev
```

Cela lance Vite en mode développement avec rechargement à chaud.  Ouvrez `http://localhost:5173` dans votre navigateur.

## Déploiement sur Raspberry Pi

Le Raspberry Pi exécute un système Linux (Raspberry Pi OS) avec un environnement de bureau léger et Chromium.  Le déploiement consiste à copier les fichiers statiques compilés (`dist/`) sur le Pi puis à configurer Chromium en mode kiosque pour charger l’interface.

### Préparation du Pi

1. Assurez‑vous que le répertoire de destination existe :

   ```bash
   ssh pi@<IP-du-Pi> "mkdir -p /home/pi/slot_ui"
   ```

2. Transférez les fichiers compilés via `scp` :

   ```bash
   # Sur votre Mac, depuis la racine du projet
   scp -r dist/* pi@<IP-du-Pi>:/home/pi/slot_ui/
   ```

   Vous pouvez automatiser cette étape en utilisant le script `deploy.sh` :

   ```bash
   ./scripts/deploy.sh pi@<IP-du-Pi>
   ```

3. Sur le Pi, éditez le fichier `/etc/xdg/openbox/autostart` pour démarrer Chromium en mode kiosque.  Modifiez ou ajoutez la ligne suivante :

   ```bash
   chromium-browser \
     --kiosk \
     --incognito \
     --noerrdialogs \
     --disable-translate \
     --autoplay-policy=no-user-gesture-required \
     --start-fullscreen \
     --disable-pinch \
     --overscroll-history-navigation=0 \
     --disable-logging \
     file:///home/pi/slot_ui/index.html
   ```

   Cette commande démarre Chromium en plein écran et charge directement votre build local.  Redémarrez le Pi ou relancez Openbox pour appliquer la modification.

## Utilisation

Une fois l’interface chargée sur le Raspberry Pi :

1. **waiting_credit** : l’écran affiche « Scanne un badge ».  Aucun crédit n’est disponible.  Appuyez sur **B** pour simuler la détection d’un badge RFID.  Le crédit est alors initialisé à `CREDIT_DEFAULT` (1000 par défaut) et l’état passe à `waiting_player`.

2. **waiting_player** : le crédit restant est affiché, un compte à rebours de 10 s se déclenche et le bouton START clignote.  Vous pouvez :
   - Appuyer sur **Enter** (ou cliquer sur START) pour lancer une partie si vous avez au moins `COST_PER_SPIN` (50 par défaut).
   - Activer/désactiver jusqu’à trois verrous de rouleaux après une défaite en utilisant les touches **A Z E R T** pour les rouleaux 1 → 5.  Les verrous ne sont disponibles qu’après une défaite et sont consommés au spin suivant.
   - Attendre l’expiration du compte à rebours : la session est alors annulée, le crédit retombe à 0 et l’état revient à `waiting_credit`.

3. **rolling** : les rouleaux tournent pendant environ 3,5 s.  Les rouleaux verrouillés ne bougent pas.  Un seul événement `spin_finished` est émis à la fin.

4. **result** : si cinq symboles identiques apparaissent sur la ligne centrale, le montant correspondant est ajouté au crédit et « Gagné ! + montant » s’affiche.  Sinon, « Perdu » est affiché.  Après 2 s, l’état retourne à `waiting_player`.  Les verrous ne sont autorisés que si la dernière partie est une défaite.

### Commandes clavier

| Touche | Action                                    |
|-------:|-------------------------------------------|
| **B**  | Simule la détection d’un badge RFID        |
| **Enter** | Lance un spin si suffisamment de crédit   |
| **Esc** | Réinitialise l’interface (reset global)    |
| **A Z E R T** | Verrouille/déverrouille les 5 roues (1 → 5) |
| **D**  | Ouvre/ferme le panneau de débogage         |
| **L**  | Change la langue (fr ↔ en)                 |

### Panneau de débogage

Appuyez sur **D** pour afficher un panneau de débogage dans l’angle supérieur droit.  Ce panneau indique :

- L’état actuel de la machine (`waiting_credit`, `waiting_player`, `rolling`, `result`).
- Le crédit courant.
- Les verrous actifs (roues verrouillées).
- Le temps restant avant expiration de la session.
- La dernière combinaison de symboles obtenue.
- Le résultat du dernier spin (win/lose et montant).
- Le nombre d’images par seconde approximatif.
- Un journal des 50 derniers événements et transitions.

## Personnalisation

La configuration (montants par défaut, durée du spin, etc.) est centralisée dans `src/state/fsm.ts`.  Vous pouvez modifier les constantes `CREDIT_DEFAULT`, `COST_PER_SPIN`, `SPIN_DURATION_MS`, `RESULT_OVERLAY_MS`, `WAITING_PLAYER_TIMEOUT_MS` et `MAX_LOCKS` selon vos besoins.

Les traductions sont stockées dans `src/i18n/fr.json` et `src/i18n/en.json`.  Pour ajouter d’autres langues, créez un nouveau fichier JSON et enregistrez‑le dans `i18n/index.ts`.

## Notes

- Les fichiers audio sont prévus mais désactivés par défaut.  Un hook `useAudio()` pourrait être ajouté ultérieurement pour jouer des sons lors des verrous, spins et résultats.
- Les animations sont optimisées pour atteindre au moins 30 fps sur un Raspberry Pi 4/5, mais le débogage d’éventuelles baisses de performances est facilité par le panneau dédié.
- Aucune persistance n’est implémentée : après un redémarrage ou un reset, le crédit est remis à zéro et les verrous sont effacés.

Bon jeu !