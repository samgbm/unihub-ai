<div align="center">

# UniHub AI

**Find your people on campus. Share your details only when you both say yes.**

[Live app](https://unihub-ai-seven.vercel.app) · [How privacy works](#how-privacy-works) · [Run it locally](#run-it-locally)

[![CI](https://github.com/samgbm/unihub-ai/actions/workflows/ci.yml/badge.svg)](https://github.com/samgbm/unihub-ai/actions/workflows/ci.yml)

![The UniHub directory](docs/images/directory.png)

</div>

## The idea

The person you need is often already at your university: the mentor who has done it before, the teammate with the missing skill, the graduate working where you want to work. You just can't find them. Student directories are closed, group chats are noisy, and social networks ask you to go public first.

UniHub is a student network that starts private. Ask for who you need in plain language, see enough to decide, and send a request. Email, phone and portfolio open only when the other person accepts, and either side can stop sharing at any time.

It is built for three universities in Lima: UNI, UPC and San Marcos.

## What you can do

- **Ask in your own words.** "Architecture mentors with CAD" becomes filters you can see and change, with a one-line reason for each match.
- **Connect by consent.** Send a request with a reason and a message. Five a day keeps them thoughtful.
- **Show your work.** A portfolio of photos and short clips, with captions and #hashtags, in a full-screen viewer with swipe and keyboard controls.
- **Sign in without a password.** A link goes to your student email, which is also what proves you belong.
- **Check the privacy yourself.** The built-in inspector shows the actual API response, so you can see that hidden values never reached your browser.
- **Use it your way.** English and Spanish, light and dark, phone and desktop.

<div align="center">

![A post open in the full-screen viewer](docs/images/viewer.png)

</div>

## How privacy works

Hiding data with CSS is not privacy. In UniHub the database decides, on every request.

| Data | Visitor | Signed-in student | Accepted connection |
| --- | --- | --- | --- |
| Name, bio, skills, photo | Only if the owner made it public | Yes | Yes |
| Email and phone | Masked | Masked | Yes |
| Portfolio photos and clips | Locked | Locked | Yes |

- **Masked at the source.** The directory reads one PostgreSQL view, `v_directory_masked`. API roles cannot read the tables behind it.
- **No shareable file links.** Photos and clips stream through the app as the person asking, so storage rules apply each time.
- **Location removed.** Photos are redrawn and MP4 metadata is blanked in the browser before upload, because phones record where you were.
- **No AI-written SQL.** Claude fills in a typed plan that is validated with Zod and run as parameterized queries. If it is unavailable, a keyword parser takes over.

## Architecture

```mermaid
flowchart LR
  B[Browser] -->|question| A[Next.js API routes]
  A -->|question, skill list| C[Claude Haiku]
  C -->|typed plan| A
  A -->|as the caller| D[(PostgreSQL: masked view and consent functions)]
  A -->|as the caller| S[(Private media storage)]
  B -->|clips, one-time URL| S
```

| Layer | Built with |
| --- | --- |
| App | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4 |
| Data and sign-in | Supabase: PostgreSQL, magic links, private storage |
| Search | Claude Haiku with structured output, Zod 4 |
| Tests | Jest, Testing Library, and the real migrations on in-memory Postgres (PGlite) |
| Hosting | Vercel, deployed from `main` |

```
src/app/api      API routes, each with structured JSON logs
src/components   UI
src/lib          Search planning, validation, media, translations
supabase         SQL migrations and email templates
tests            Database harness and invented personas
```

## Run it locally

You need Node.js 24 and a Supabase project.

```bash
git clone https://github.com/samgbm/unihub-ai.git
cd unihub-ai
npm install
cp .env.example .env.local
npm run dev
```

1. Fill in `.env.local`. `ANTHROPIC_API_KEY` is optional: without it, search uses keywords.
2. Apply the files in `supabase/migrations` in order. Migration 005 sets the admin address, so change it to yours first.
3. In Supabase, add `http://localhost:3000/auth/callback` to the allowed redirect URLs and use the email templates in `supabase/templates`.

Before opening a pull request:

```bash
npm run lint && npm run typecheck && npm test && npm run build
```

## About the data

Profiles marked "Dummy profile" are invented, so the product can be explored before students join. Real profiles are only ever added by their owners.
