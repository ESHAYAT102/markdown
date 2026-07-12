# markdown

Turn Markdown into a permanent, shareable page.

Paste Markdown or drop a `.md` file and get a unique URL instantly. Syntax highlighting, GFM support, dark mode, and bookmarking included.

## Tech Stack

Next.js 16, React 19, TypeScript, Tailwind CSS, shadcn/ui, PostgreSQL (Neon)

## Getting Started

```bash
bun install
```

Set `DATABASE_URL` in `.env.local` to a PostgreSQL connection string (MongoDB or other databases won't work), then:

```bash
bun run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Features

- Publish Markdown to a unique short URL
- Anonymous pages expire after 24h; logged-in pages persist
- GitHub Flavored Markdown (tables, task lists, strikethrough)
- Syntax-highlighted code blocks with copy button
- Light/dark theme toggle (`D` key)
- Bookmark and manage your pages from a dashboard
- Share via Web Share API or clipboard

## Scripts

| Command | Description |
|---|---|
| `bun run dev` | Start dev server |
| `bun run build` | Production build |
| `bun run start` | Start production server |
| `bun run lint` | Lint with ESLint |
| `bun run typecheck` | Type-check with TypeScript |
| `bun run format` | Format with Prettier |
