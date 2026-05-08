"use server"

import { fetchCardPage } from "../tcgdex/fetchCardPage"

export async function fetchCards(page: number) {
  return fetchCardPage(page)
}
