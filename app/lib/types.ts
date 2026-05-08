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
}
