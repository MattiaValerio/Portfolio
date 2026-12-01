# 🎨 Mattia Valerio - Portfolio

Per il deploy sul VPS con Coolify e il passaggio da Vercel, consulta
[DEPLOYMENT.md](./DEPLOYMENT.md).

[![Next.js](https://img.shields.io/badge/Next.js-15-black?logo=next.js)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-blue?logo=typescript)](https://www.typescriptlang.org/)
[![TailwindCSS](https://img.shields.io/badge/TailwindCSS-4-38bdf8?logo=tailwind-css)](https://tailwindcss.com/)
[![shadcn/ui](https://img.shields.io/badge/shadcn%2Fui-latest-black)](https://ui.shadcn.com/)
![Portfolio Preview](https://img.shields.io/badge/Status-Production%20Ready-success)


## ✨ Caratteristiche

- 🎨 **Design minimale e moderno** con palette personalizzata
- 🌓 **Dark/Light mode** con persistenza
- 📱 **Completamente responsive** (mobile, tablet, desktop)
- ⚡ **Animazioni fluide** con Framer Motion
- 🎯 **SEO ottimizzato** con meta tags completi
- 🔧 **Componenti riutilizzabili** con shadcn/ui
- 🚀 **Performance ottimizzate** con Next.js 15



## 📁 Struttura del Progetto

```
portfolio/
├── apps/
│   └── web/                    # Applicazione Next.js principale
│       ├── app/                # App Router di Next.js
│       │   ├── layout.tsx      # Layout principale + SEO
│       │   ├── page.tsx        # Home page
│       │   ├── sitemap.ts      # Sitemap automatico
│       │   └── manifest.ts     # PWA manifest
│       └── components/         # Componenti React
│           ├── hero.tsx
│           ├── about.tsx
│           ├── skills.tsx
│           ├── projects.tsx
│           ├── contact.tsx
│           ├── navbar.tsx
│           └── footer.tsx
├── packages/
│   ├── ui/                     # Libreria UI condivisa
│   │   └── src/
│   │       ├── components/     # shadcn/ui components
│   │       ├── styles/         # Tema e colori personalizzati
│   │       └── lib/            # Utility functions
│   ├── eslint-config/          # Configurazioni ESLint
│   └── typescript-config/      # Configurazioni TypeScript
└── structure.json              # Dati strutturati del portfolio
```

## 🎯 Sezioni del Portfolio

| Sezione        | Descrizione                                  |
| -------------- | -------------------------------------------- |
| **Hero**       | Introduzione con nome, ruolo e CTA buttons   |
| **Chi sono**   | Descrizione professionale dettagliata        |
| **Competenze** | Skills organizzate per categoria (24 totali) |
| **Progetti**   | 3 progetti principali con tech stack e links |
| **Contatti**   | Email e link social (GitHub, LinkedIn)       |
| **Footer**     | Copyright e social icons                     |

## 🛠️ Stack Tecnologico

### Core

- **Next.js 15** - Framework React con App Router
- **TypeScript** - Type safety e migliore DX
- **TailwindCSS v4** - Utility-first CSS

### UI & Animazioni

- **shadcn/ui** - Componenti accessibili e personalizzabili
- **Framer Motion** - Animazioni fluide e performanti
- **Lucide React** - Icone moderne e leggere

### Tooling

- **Turborepo** - Gestione monorepo efficiente
- **pnpm** - Package manager veloce
- **ESLint** - Linting e code quality


## 📊 Performance

Il portfolio è ottimizzato per:

- ⚡ **First Contentful Paint** < 1s
- 🎯 **Time to Interactive** < 2s
- 💯 **Lighthouse Score** > 90


## 🌐 SEO

### Meta Tags Inclusi

- ✅ Title e Description
- ✅ Keywords strategiche
- ✅ Open Graph (Facebook, LinkedIn)
- ✅ Twitter Cards
- ✅ Sitemap.xml automatico
- ✅ robots.txt
- ✅ Web Manifest (PWA ready)


## 📱 Browser Support

| Browser | Support        |
| ------- | -------------- |
| Chrome  | ✅ Latest      |
| Firefox | ✅ Latest      |
| Safari  | ✅ Latest      |
| Edge    | ✅ Latest      |
| Mobile  | ✅ iOS/Android |


## 🔗 Contatti

- **Email**: [mattiavalerio.dev@gmail.com](mailto:mattiavalerio.dev@gmail.com)
- **GitHub**: [github.com/mattiavalerio](https://github.com/mattiavalerio)
- **LinkedIn**: [linkedin.com/in/mattiavalerio](https://www.linkedin.com/in/mattiavalerio/)


## 📄 Licenza

© 2026 Mattia Valerio. Tutti i diritti riservati.
