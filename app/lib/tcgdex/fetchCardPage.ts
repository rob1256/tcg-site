import { Query } from "@tcgdex/sdk"
import type { CardModel } from "@tcgdex/sdk"

import tcgdex from "./sdk"
import type { CardSummary } from "../types"

export const PAGE_SIZE = 48

// Convert CardModel instances to plain object so it can pass between server-side and client-side context
function toCardSummary(card: CardModel): CardSummary {
  return {
    id: card.id,
    localId: card.localId,
    name: card.name,
    imageUrl: card.image ? card.getImageURL("high", "webp") : null,
    hp: card.hp,
    stage: card.stage,
    category: card.category,
    types: card.types,
    attacks: card.attacks,
    set: {
      id: card.set.id,
      cardCount: { official: card.set.cardCount.official },
    },
  }
}

export async function fetchCardPage(page: number): Promise<{
  cards: CardSummary[]
  hasMore: boolean
}> {
  const resumes = await tcgdex.card.list(
    Query.create().paginate(page, PAGE_SIZE).sort("name", "ASC"),
  )
  const cardModels = await Promise.all(resumes.map((r) => r.getCard()))
  const cards = cardModels
    .filter((c): c is CardModel => c !== null)
    .map(toCardSummary)

  return {
    cards,
    hasMore: resumes.length === PAGE_SIZE,
  }
}
