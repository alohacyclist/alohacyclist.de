# alohacyclist.de

Persönliche Seite von Christian Müller: Projekte und ein 3D-Radfahrer, der sein Tempo aus Leistung, Steigung, Wind und Rollwiderstand berechnet.

## Stack

- [Astro](https://astro.build) für die statischen Seiten
- [Three.js](https://threejs.org) für den Fahrer (`src/scripts/rider/`)
- Schriften über Fontsource, lokal ausgeliefert
- Deployment über GitHub Pages (`.github/workflows/deploy.yml`)

## Sprachen

Die Startseite gibt es deutsch (`/`) und englisch (`/en/`). Beide entstehen aus `src/components/Home.astro`:

- `src/i18n/page.js`: Texte der Seite
- `src/i18n/ride.js`: Etappennamen, Stationen und alles, was die Skripte des Fahrers in die Seite schreiben
- `src/model.de.html`, `src/model.en.html`: Abschnitt „Modell und Quellen“

Die Abschnitts-IDs sind in beiden Sprachen gleich, weil Skripte und Höhenprofil die Etappen darüber finden. Impressum und Datenschutz gibt es nur deutsch.

## Entwicklung

```sh
npm install
npm run dev      # http://localhost:4321
npm run build    # statische Seite in dist/
```

## Fahrmodell

Formeln und Quellen stehen auf der Startseite im Abschnitt „Modell und Quellen“ (`src/model.de.html`, englisch `src/model.en.html`).
