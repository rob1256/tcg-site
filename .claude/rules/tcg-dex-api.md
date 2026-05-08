# TCGdex SDK Reference

Context file for Claude Code. Documents the `@tcgdex/sdk` TypeScript SDK for browsing Pokémon TCG cards, sets, series, images, and prices.

## Installation & Init

```bash
npm i @tcgdex/sdk   # already installed
```

```typescript
import TCGdex from "@tcgdex/sdk";
const tcgdex = new TCGdex("en"); // pass a SupportedLanguages code
```

### Supported Languages

```
'en' | 'fr' | 'es' | 'es-mx' | 'it' | 'pt' | 'pt-br' |
'de' | 'nl' | 'pl' | 'ru' | 'ja' | 'ko' | 'zh-tw' | 'id' | 'th' | 'zh-cn'
```

### Configuration

```typescript
tcgdex.setLang("fr");
tcgdex.setEndpoint("https://api.tcgdex.net/v2"); // default
tcgdex.setCacheTTL(3600); // seconds; built-in cache prevents hammering the API
```

---

## Core Endpoints

### Cards

```typescript
const card = await tcgdex.card.get("swsh3-136"); // Card | null
const allCards = await tcgdex.card.list(); // CardResume[]
const random = await tcgdex.random.card(); // Card
```

### Sets

```typescript
const set = await tcgdex.set.get("swsh3"); // Set | null
const allSets = await tcgdex.set.list(); // SetResume[]
const random = await tcgdex.random.set(); // Set
```

### Series

```typescript
const serie = await tcgdex.serie.get("swsh"); // Serie | null
const allSeries = await tcgdex.serie.list(); // SerieResume[]
const random = await tcgdex.random.serie(); // Serie
```

---

## Object Navigation (traversal)

```typescript
// Card → Set → Serie
const card = await tcgdex.card.get("swsh3-136");
const set = await card.getSet();
const serie = await set.getSerie();

// Set → cards
const set = await tcgdex.set.get("swsh3");
const cardResume = set.cards[0]; // CardResume (lightweight)
const fullCard = await cardResume.getCard();

// Serie → sets
const serie = await tcgdex.serie.get("swsh");
const setResume = serie.sets[0]; // SetResume (lightweight)
const fullSet = await setResume.getSet();
```

---

## Images

### Card images

`CardResume` and `Card` both expose `getImageURL()`:

```typescript
card.getImageURL("high", "png"); // full-res PNG
card.getImageURL("low", "webp"); // compressed WebP (good default for web)
card.getImageURL(); // defaults: quality=high, ext=png
```

`card.image` holds the base URL without quality/extension suffix. Always use `getImageURL()` to build the full URL.

- Quality: `'low' | 'high'`
- Extension: `'jpg' | 'webp' | 'png'`

### Set logo & symbol

```typescript
set.logo; // string | undefined  — set branding image URL
set.symbol; // string | undefined  — small set-symbol icon URL
```

### Serie logo

```typescript
serieResume.getImageURL("webp"); // SerieResume also has getImageURL(extension?)
serie.logo; // raw URL without extension
```

---

## Querying / Filtering

Import `Query` alongside the default export:

```typescript
import TCGdex, { Query } from "@tcgdex/sdk";
```

### Filter operators

| Method                                                 | Behaviour                              |
| ------------------------------------------------------ | -------------------------------------- |
| `.equal(key, value)`                                   | Lax match (contains, case-insensitive) |
| `.contains(key, value)`                                | Alias of `equal`                       |
| `.like(key, value)`                                    | Alias of `equal`                       |
| `.includes(key, value)`                                | Alias of `equal`                       |
| `.greaterOrEqualThan(key, n)`                          | `>=` numeric                           |
| `.lesserOrEqualThan(key, n)`                           | `<=` numeric                           |
| `.greaterThan(key, n)`                                 | `>` numeric                            |
| `.lesserThan(key, n)`                                  | `<` numeric                            |
| `.isNull(key)`                                         | Field has no value                     |
| `.not.equal / .not.contains / .not.like / .not.isNull` | Negated forms                          |

### Sort & paginate

```typescript
.sort('localId', 'ASC')      // or 'DESC'
.paginate(page, itemsPerPage) // page is 1-indexed
```

### Examples

```typescript
// Pikachu cards with HP between 60–69, sorted by localId
const cards = await tcgdex.card.list(
  Query.create()
    .equal("name", "Pikachu")
    .greaterOrEqualThan("hp", 60)
    .lesserThan("hp", 70)
    .sort("localId", "ASC"),
);

// Cards whose localId contains '5' but not 'tg' (exclude trainer gallery)
const cards = await tcgdex.card.list(
  Query.create().contains("localId", "5").not.contains("localId", "tg"),
);

// Page 2, 20 items per page
const page2 = await tcgdex.card.list(Query.create().paginate(2, 20));
```

---

## Attribute / Filter Endpoints

Return cards grouped by a specific attribute value.

```typescript
await tcgdex.type.get("fire"); // StringEndpoint: { name, cards[] }
await tcgdex.rarity.get("rare");
await tcgdex.hp.get("90");
await tcgdex.illustrator.get("TOKIYA");
await tcgdex.stage.get("Stage2");
await tcgdex.regulationMark.get("F");
await tcgdex.trainerType.get("Item");
await tcgdex.energyType.get("Special");
await tcgdex.retreat.get("2");
await tcgdex.suffixe.get("EX");
await tcgdex.variant.get("holo");
await tcgdex.categorie.get("Pokemon");
await tcgdex.dexID.get("25"); // Pikachu

// List all possible values for an attribute
await tcgdex.type.list(); // string[]
await tcgdex.rarity.list();
// etc.
```

---

## Data Models

### `CardResume` (lightweight, used in lists)

```typescript
{
  id: string        // e.g. 'swsh3-136'
  localId: string   // card number within its set, e.g. '136'
  name: string
  image?: string    // base URL — use getImageURL() instead
}
// Methods:
getImageURL(quality?: Quality, extension?: Extension): string
getCard(): Promise<Card>
```

### `Card` (full object, extends CardResume)

```typescript
{
  // from CardResume
  id, localId, name, image?,

  // common
  illustrator?: string
  rarity: string          // 'None' | 'Common' | 'Uncommon' | 'Rare' | 'Ultra Rare' | 'Secret Rare'
  category: string        // 'Pokemon' | 'Trainer' | 'Energy'
  set: SetResume
  legal: { standard: boolean, expanded: boolean }
  regulationMark?: string // rotation mark, Sword & Shield+
  variants?: Variants     // { normal?, reverse?, holo?, firstEdition? }
  variantsDetailed?: VariantsDetailed[]  // newer, preferred over variants
  boosters?: Booster[]
  updated: string         // ISO 8601

  // Pokémon-only
  dexId?: number[]
  hp?: number
  types?: string[]
  evolveFrom?: string
  description?: string
  level?: number | string  // 'X' for LEVEL-UP cards
  stage?: string           // 'Basic' | 'Stage1' | 'Stage2' | 'MEGA' | 'VMAX' | 'BREAK' | etc.
  suffix?: string          // 'EX' | 'GX' | 'V' | 'Legend' | 'Prime' | 'SP' | 'TAG TEAM-GX'
  weight?: string
  item?: { name: string, effect: string }
  abilities?: Array<{ type: string, name: string, effect: string }>
  attacks?: Array<{ cost?: string[], name: string, effect?: string, damage?: string | number }>
  weaknesses?: Array<{ type: string, value?: string }>
  resistances?: Array<{ type: string, value?: string }>
  retreat?: number

  // Trainer-only
  effect?: string
  trainerType?: string

  // Energy-only
  energyType?: string
}
// Methods:
getImageURL(quality?, extension?): string
getCard(): Promise<Card>   // refreshes self
getSet(): Promise<Set>
```

> **Note:** `pricing` (TCGPlayer / Cardmarket data) is defined in the REST API spec but is **not exposed** in the current TypeScript SDK types (`tcgdex.d.ts`). If you need pricing, use the raw REST API or `tcgdex.fetchCard()` (legacy method that returns the plain API object).

### `SetResume` (lightweight)

```typescript
{
  id: string
  name: string
  logo?: string
  symbol?: string
  cardCount: { total: number, official: number }
}
// Methods:
getSet(): Promise<Set>
```

### `Set` (full object, extends SetResume)

```typescript
{
  id, name, logo?, symbol?,
  serie: SerieResume
  releaseDate: string           // 'yyyy-mm-dd'
  tcgOnline?: string            // online format code
  variants?: Variants
  legal: { standard: boolean, expanded: boolean }
  cardCount: {
    total: number, official: number,
    normal: number, reverse: number, holo: number, firstEd?: number
  }
  cards: CardResume[]
  boosters?: Booster[]
}
// Methods:
getSerie(): Promise<Serie | null>
```

### `SerieResume` (lightweight)

```typescript
{
  id: string
  name: string
  logo?: string
}
// Methods:
getImageURL(extension?: Extension): string
getSerie(): Promise<Serie>
```

### `Serie` (full object, extends SerieResume)

```typescript
{
  id, name, logo?,
  sets: SetResume[]
}
```

### `StringEndpoint` (attribute result)

```typescript
{
  name: string        // the attribute value, e.g. 'fire'
  cards: CardResume[]
}
```

---

## Pricing (REST API only)

The TypeScript SDK types do not include pricing fields. The raw REST API response for a card may include a `pricing` object:

```
pricing.tcgplayer:
  normal/holo/reverse/firstEdition:
    lowPrice, midPrice, highPrice, marketPrice, directLowPrice

pricing.cardmarket:
  normal/holo:
    avg, low, trend, avg1, avg7, avg30
    (foil variants: avg-holo, low-holo, trend-holo, avg1-holo, avg7-holo, avg30-holo)
```

To access pricing via the SDK you can use the legacy `fetchCard` method and cast manually:

```typescript
const raw = await tcgdex.fetchCard("swsh3-136"); // returns Card (plain object, not model)
const pricing = (raw as any).pricing;
```

---

## REST API (direct use)

Base URL: `https://api.tcgdex.net/v2/{lang}`

All requests are GET. Language is part of the path, e.g.:

- `https://api.tcgdex.net/v2/en/cards/swsh3-136`
- `https://api.tcgdex.net/v2/en/sets/swsh3`
- `https://api.tcgdex.net/v2/en/series/swsh`

### Query parameters (filtering)

| Prefix              | Meaning           | Example            |
| ------------------- | ----------------- | ------------------ |
| _(none)_            | lax contains      | `name=pikachu`     |
| `eq:`               | strict equality   | `name=eq:Pikachu`  |
| `neq:`              | strict not-equal  | `name=neq:Pikachu` |
| `not:` / `notlike:` | lax not-contains  | `name=not:pikachu` |
| `gte:`              | >=                | `hp=gte:50`        |
| `lte:`              | <=                | `hp=lte:50`        |
| `gt:`               | >                 | `hp=gt:50`         |
| `lt:`               | <                 | `hp=lt:50`         |
| `null:`             | field is null     | `effect=null:`     |
| `notnull:`          | field is not null | `effect=notnull:`  |

Pipe for OR: `name=eq:Furret|Pikachu`

### Sorting & pagination

```
sort:field=name&sort:order=ASC
pagination:page=2&pagination:itemsPerPage=20
```

---

## Common Patterns for a Browsing Site

```typescript
// Browse all series → sets → cards
const series = await tcgdex.serie.list(); // SerieResume[]
const serie = await tcgdex.serie.get("swsh"); // Serie with sets[]
const set = await tcgdex.set.get("swsh3"); // Set with cards[]

// Card detail page
const card = await tcgdex.card.get("swsh3-136");
const imgUrl = card.getImageURL("high", "webp");

// Search by name
const results = await tcgdex.card.list(
  Query.create().equal("name", "Charizard"),
);

// Filter cards in a set that are standard-legal
const cards = await tcgdex.card.list(
  Query.create().equal("set.id", "swsh3").equal("legal.standard", "true"),
);
```
