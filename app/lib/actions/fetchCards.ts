"use server"

import { fetchCardPage } from "../tcgdex/fetchCardPage"

export async function fetchCards(page: number, name?: string) {
  return fetchCardPage(page, name)
}
