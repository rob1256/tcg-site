import "@testing-library/jest-dom";

import type { CardModel } from "@tcgdex/sdk";

import { fetchCardPage, PAGE_SIZE } from "./fetchCardPage";

// ------------------------------------
// Module mocks
// ------------------------------------

// Query uses a fluent builder — each method must return `this`
jest.mock("@tcgdex/sdk", () => ({
  Query: {
    create: jest.fn(() => ({
      paginate: jest.fn().mockReturnThis(),
      sort: jest.fn().mockReturnThis(),
      equal: jest.fn().mockReturnThis(),
      like: jest.fn().mockReturnThis(),
    })),
  },
}));

jest.mock("./sdk", () => ({
  __esModule: true,
  default: { card: { list: jest.fn() } },
}));

const mockList: jest.Mock = jest.requireMock("./sdk").default.card.list;

// ------------------------------------
// Helpers
// ------------------------------------

function makeCardModel(overrides: object = {}): CardModel {
  return {
    id: "swsh3-136",
    localId: "136",
    name: "Pikachu",
    image: "https://assets.tcgdex.net/card",
    getImageURL: jest.fn().mockReturnValue("https://assets.tcgdex.net/card/high.webp"),
    hp: 60,
    stage: "Basic",
    category: "Pokemon",
    types: ["Lightning"],
    attacks: [{ name: "Thunderbolt", cost: ["Lightning"], damage: 90 }],
    set: { id: "swsh3", cardCount: { official: 189, total: 210 } },
    ...overrides,
  } as unknown as CardModel;
}

// Wraps a CardModel in the CardResume shape that tcgdex.card.list returns
function makeResume(model: CardModel | null = null) {
  return { getCard: jest.fn().mockResolvedValue(model ?? makeCardModel()) };
}

// ------------------------------------
// Tests
// ------------------------------------

describe("fetchCardPage", () => {
  describe("resume fetching", () => {
    it("calls getCard on every resume returned by list", async () => {
      const resumes = [makeResume(), makeResume(), makeResume()];
      mockList.mockResolvedValue(resumes);

      await fetchCardPage(1);

      for (const resume of resumes) {
        expect(resume.getCard).toHaveBeenCalledTimes(1);
      }
    });

    it("excludes null card models from the result", async () => {
      mockList.mockResolvedValue([
        makeResume(makeCardModel({ id: "card-1" })),
        { getCard: jest.fn().mockResolvedValue(null) },
        makeResume(makeCardModel({ id: "card-3" })),
      ]);

      const { cards } = await fetchCardPage(1);

      expect(cards).toHaveLength(2);
    });
  });

  describe("hasMore", () => {
    it("is true when the number of resumes equals PAGE_SIZE", async () => {
      mockList.mockResolvedValue(
        Array.from({ length: PAGE_SIZE }, () => makeResume()),
      );

      const { hasMore } = await fetchCardPage(1);

      expect(hasMore).toBe(true);
    });

    it("is false when fewer resumes than PAGE_SIZE are returned", async () => {
      mockList.mockResolvedValue(
        Array.from({ length: 10 }, () => makeResume()),
      );

      const { hasMore } = await fetchCardPage(1);

      expect(hasMore).toBe(false);
    });

    it("is false and returns an empty cards array when no resumes are returned", async () => {
      mockList.mockResolvedValue([]);

      const { cards, hasMore } = await fetchCardPage(1);

      expect(cards).toEqual([]);
      expect(hasMore).toBe(false);
    });
  });

  describe("toCardSummary mapping", () => {
    it("maps all fields from a CardModel to a plain CardSummary", async () => {
      const model = makeCardModel();
      mockList.mockResolvedValue([makeResume(model)]);

      const { cards } = await fetchCardPage(1);

      expect(cards[0]).toEqual({
        id: "swsh3-136",
        localId: "136",
        name: "Pikachu",
        imageUrl: "https://assets.tcgdex.net/card/high.webp",
        hp: 60,
        stage: "Basic",
        category: "Pokemon",
        types: ["Lightning"],
        attacks: [{ name: "Thunderbolt", cost: ["Lightning"], damage: 90 }],
        set: { id: "swsh3", cardCount: { official: 189 } },
        price: null,
      });
    });

    it("calls getImageURL with high quality webp", async () => {
      const model = makeCardModel();
      mockList.mockResolvedValue([makeResume(model)]);

      await fetchCardPage(1);

      expect(model.getImageURL).toHaveBeenCalledWith("high", "webp");
    });

    it("sets imageUrl to null when card.image is absent", async () => {
      const model = makeCardModel({ image: undefined });
      mockList.mockResolvedValue([makeResume(model)]);

      const { cards } = await fetchCardPage(1);

      expect(cards[0].imageUrl).toBeNull();
    });

    it("does not call getImageURL when card.image is absent", async () => {
      const model = makeCardModel({ image: undefined });
      mockList.mockResolvedValue([makeResume(model)]);

      await fetchCardPage(1);

      expect(model.getImageURL).not.toHaveBeenCalled();
    });
  });

  describe("extractPrice", () => {
    it("returns null when card has no pricing", async () => {
      mockList.mockResolvedValue([makeResume(makeCardModel())]);

      const { cards } = await fetchCardPage(1);

      expect(cards[0].price).toBeNull();
    });

    it("returns EUR price from cardmarket avg", async () => {
      const model = makeCardModel({ pricing: { cardmarket: { avg: 2.5 } } });
      mockList.mockResolvedValue([makeResume(model)]);

      const { cards } = await fetchCardPage(1);

      expect(cards[0].price).toEqual({ amount: 2.5, currency: "EUR" });
    });

    it("falls back to avg-holo when avg is absent", async () => {
      const model = makeCardModel({ pricing: { cardmarket: { "avg-holo": 5.0 } } });
      mockList.mockResolvedValue([makeResume(model)]);

      const { cards } = await fetchCardPage(1);

      expect(cards[0].price).toEqual({ amount: 5.0, currency: "EUR" });
    });

    it("returns null when cardmarket has neither avg nor avg-holo", async () => {
      const model = makeCardModel({ pricing: { cardmarket: { low: 1.0 } } });
      mockList.mockResolvedValue([makeResume(model)]);

      const { cards } = await fetchCardPage(1);

      expect(cards[0].price).toBeNull();
    });
  });

  describe("name filter", () => {
    let mockQueryInstance: { paginate: jest.Mock; sort: jest.Mock; equal: jest.Mock; like: jest.Mock };

    beforeEach(() => {
      const MockQuery = jest.requireMock("@tcgdex/sdk").Query;
      mockQueryInstance = {
        paginate: jest.fn().mockReturnThis(),
        sort: jest.fn().mockReturnThis(),
        equal: jest.fn().mockReturnThis(),
        like: jest.fn().mockReturnThis(),
      };
      MockQuery.create.mockReturnValue(mockQueryInstance);
      mockList.mockResolvedValue([]);
    });

    it("does not apply a name filter when name is not provided", async () => {
      await fetchCardPage(1);

      expect(mockQueryInstance.like).not.toHaveBeenCalled();
    });

    it("applies a partial name filter when name is provided", async () => {
      await fetchCardPage(1, "pikachu");

      expect(mockQueryInstance.like).toHaveBeenCalledWith("name", "pikachu");
    });
  });
});
