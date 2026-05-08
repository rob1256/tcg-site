# TCG Site

A Pokémon TCG card browser built to explore Next.js App Router and React Server Component patterns. Cards are fetched server-side via the TCGdex API and rendered in an infinite-scroll grid with name search and per-card pricing.

## Tech stack

| | Why |
|---|---|
| **Next.js App Router** | RSC means TCGdex API calls never reach the client. Card data crosses the RSC→client boundary as plain serialisable JSON, keeping the client bundle small. |
| **`@tcgdex/sdk`** | Typed SDK for the TCGdex API with a built-in 1h cache — no extra caching layer needed. |
| **Tailwind CSS v4** | Config lives in CSS via `@theme` blocks; no separate config file. |
| **TypeScript** | Enforces the RSC→client serialisation boundary — `CardSummary` (plain object) vs `CardModel` (has methods, server-only). |

## Running locally

```bash
npm run dev     # dev server on localhost:3000
npm test        # Jest test suite with coverage
npm run build   # production build
```

## Potential improvements

- Card detail page with full stats, abilities, weaknesses, and set info
- Browse by set or series
- Additional filtering and sorting — by type, rarity, HP, price
- Show result count for searches
- List view alongside the current grid view
- Multi-language support (the SDK has built-in language switching)
- Tailwind theme for shared colours and type styles
- Batch card fetching to reduce API calls on page load
