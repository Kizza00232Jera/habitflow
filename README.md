<div align="center">

# HabitFlow

**Track habits. Plan tasks. Stay consistent.**

[![Live demo](https://img.shields.io/badge/Live_demo-habitflow--omega.vercel.app-F97316?style=for-the-badge)](https://habitflow-omega.vercel.app)
[![Case study](https://img.shields.io/badge/Case_study-antoniojerkovic.com-080C18?style=for-the-badge)](https://antoniojerkovic.com/projects/habit-flow)

![React](https://img.shields.io/badge/React_19-20232A?logo=react&logoColor=61DAFB)
![Vite](https://img.shields.io/badge/Vite-646CFF?logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-38B2AC?logo=tailwindcss&logoColor=white)
![PWA](https://img.shields.io/badge/PWA-5A0FC8?logo=pwa&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-green)

<img src="docs/screenshots/welcome.png" alt="HabitFlow" width="760">

</div>

An offline-first habit tracker and weekly planner. There is no account and no backend for your data: everything lives in your browser, so it works on a plane, loads instantly, and stays yours. Install it to your phone or desktop and it behaves like a native app.

## Features

- **Offline-first** — habits and tasks are stored locally in IndexedDB and are always available, online or not.
- **Habits and tasks in one place** — daily habits alongside a weekly task planner.
- **Streaks** — keep a chain going and see it at a glance.
- **Monthly grid** — a calendar heat-grid of everything you have done.
- **Charts** — simple progress visualisations so you can see trends, not just today.
- **Installable (PWA)** — add to home screen on iOS and Android, works like a native app.
- **Optional reminders** — opt in to web-push reminders so a missed habit nudges you.

## Tech stack

| Layer | Technology |
| --- | --- |
| Framework | React 19 + Vite |
| Styling | Tailwind CSS |
| Local storage | Dexie (IndexedDB) |
| State | Zustand |
| Charts | Recharts |
| Offline / install | vite-plugin-pwa + Workbox |
| Reminders (optional) | Web Push + Upstash QStash + Resend |
| Dates | date-fns |

## Run it locally

Prerequisites: Node 18+.

```bash
git clone https://github.com/Kizza00232Jera/habitflow.git
cd habitflow
npm install
npm run dev
```

The app runs fully offline out of the box. Push reminders are optional and need their own keys; copy `.env.example` to `.env` and fill in the Upstash and Resend values if you want them.

```bash
npm run build     # production build
npm run preview   # preview the production build locally
```

## License

[MIT](LICENSE) © Antonio Jerković
