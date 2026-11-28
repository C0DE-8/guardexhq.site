# GuardexHQ frontend

A responsive React and Vite frontend for GuardexHQ. It includes an expanded landing page, a contact page with sample community officers, and a local chat preview. The chat is frontend-only and does not send messages to real officers.

## Development

```sh
npm install
npm run dev
```

## Checks

```sh
npm run lint
npm run build
```

## Structure

- `src/pages/landing/Landing.jsx` — landing page and service highlights
- `src/pages/contact/Contact.jsx` — contact page and officer selection
- `src/components/ChatPanel.jsx` — local, interactive chat preview
- `src/components/Reveal.jsx` — accessible scroll-triggered section reveals
- `src/components/SiteHeader.jsx` and `SiteFooter.jsx` — shared site chrome
- `src/assets/photos/` — locally bundled community photographs
- `public/guardexhq-icon.svg` and `public/social-card.svg` — favicon and link-preview artwork

## Photo sources

Community photos are downloaded from Unsplash and bundled locally:

- [Community gathering photo](https://images.unsplash.com/photo-1529156069898-49953e39b3ac)
- [Community conversation photo](https://images.unsplash.com/photo-1511632765486-a01980e01a18)

The share-preview URL in `index.html` uses `https://guardexhq.site/social-card.svg`; update it if the production domain changes.
