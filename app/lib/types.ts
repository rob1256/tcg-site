export type Currency = "USD" | "EUR";

export interface CardSummary {
  id: string
  localId: string
  name: string
  imageUrl: string | null
  hp?: number
  stage?: string
  category: string
  types?: string[]
  attacks?: Array<{
    name: string
    cost?: string[]
    damage?: string | number
    effect?: string
  }>
  set: {
    id: string
    cardCount: { official: number }
  }
  price?: { amount: number; currency: Currency } | null
}

// price object isn't defined in packages typescript definition, so we build it ourselves
interface CardmarketPricing {
  updated?: number
  unit?: number
  avg?: number
  low?: number
  trend?: number
  avg1?: number
  avg7?: number
  avg30?: number
  "avg-holo"?: number
  "low-holo"?: number
  "trend-holo"?: number
  "avg1-holo"?: number
  "avg7-holo"?: number
  "avg30-holo"?: number
}

export interface CardPricing {
  cardmarket?: CardmarketPricing
}
