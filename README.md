# alohacyclist.de

Persönliche Seite von Christian Müller: Projekte und ein 3D-Radfahrer, der sein Tempo aus Leistung, Steigung, Wind und Rollwiderstand berechnet.

## Stack

- [Astro](https://astro.build) für die statischen Seiten
- [Three.js](https://threejs.org) für den Fahrer (`src/scripts/rider.js`)
- Schriften über Fontsource, lokal ausgeliefert
- Deployment über GitHub Pages (`.github/workflows/deploy.yml`)

## Entwicklung

```sh
npm install
npm run dev      # http://localhost:4321
npm run build    # statische Seite in dist/
```

## Fahrmodell

Formeln und Quellen stehen auf der Startseite im Abschnitt „Modell und Quellen“ (`src/model.html`).
