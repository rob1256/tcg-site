import "@testing-library/jest-dom";
import { act, fireEvent, render, screen } from "@testing-library/react";

import { fetchCards } from "@/app/lib/actions/fetchCards";
import type { CardSummary } from "@/app/lib/types";

import CardGrid from "./CardGrid";

// ------------------------------------
// Module mocks
// ------------------------------------

jest.mock("./CardOverview", () => ({
  __esModule: true,
  default: ({ cardDetails }: { cardDetails: CardSummary }) => (
    <div data-testid="card">{cardDetails.name}</div>
  ),
}));

jest.mock("./LoadingSpinner", () => ({
  __esModule: true,
  default: () => <div data-testid="loading-spinner" />,
}));

jest.mock("./SearchInput", () => ({
  __esModule: true,
  default: ({
    value,
    onChange,
  }: {
    value: string;
    onChange: (v: string) => void;
  }) => (
    <input
      data-testid="search-input"
      value={value}
      onChange={(e) => onChange(e.target.value)}
    />
  ),
}));

jest.mock("@/app/lib/actions/fetchCards", () => ({
  fetchCards: jest.fn(),
}));

const mockFetchCards = fetchCards as jest.MockedFunction<typeof fetchCards>;

// ------------------------------------
// IntersectionObserver mock
// ------------------------------------

const mockObserve = jest.fn();
const mockDisconnect = jest.fn();
let triggerIntersection: (isIntersecting: boolean) => void = () => {};

beforeEach(() => {
  mockObserve.mockClear();
  mockDisconnect.mockClear();
  mockFetchCards.mockClear();

  window.IntersectionObserver = jest
    .fn()
    .mockImplementation((callback: IntersectionObserverCallback) => {
      triggerIntersection = (isIntersecting) => {
        callback(
          [{ isIntersecting } as IntersectionObserverEntry],
          {} as IntersectionObserver,
        );
      };
      return {
        observe: mockObserve,
        disconnect: mockDisconnect,
        unobserve: jest.fn(),
      };
    }) as unknown as typeof IntersectionObserver;
});

// ------------------------------------
// Test data
// ------------------------------------

function makeCard(id: string): CardSummary {
  return {
    id,
    localId: "1",
    name: `Card ${id}`,
    category: "Pokemon",
    imageUrl: null,
    set: { id: "test", cardCount: { official: 100 } },
  };
}

const INITIAL = [makeCard("a"), makeCard("b"), makeCard("c")];
const PAGE_2 = [makeCard("d"), makeCard("e"), makeCard("f")];

// ------------------------------------
// Tests
// ------------------------------------

describe("CardGrid", () => {
  describe("initial render", () => {
    it("renders all initial cards", () => {
      render(<CardGrid initialCards={INITIAL} initialHasMore={true} />);
      expect(screen.getAllByTestId("card")).toHaveLength(3);
    });

    it("shows 'All cards loaded' immediately when initialHasMore is false", () => {
      render(<CardGrid initialCards={INITIAL} initialHasMore={false} />);
      expect(screen.getByText("All cards loaded")).toBeInTheDocument();
    });

    it("does not show spinner, error, or exhausted message on first render with more pages", () => {
      render(<CardGrid initialCards={INITIAL} initialHasMore={true} />);
      expect(screen.queryByTestId("loading-spinner")).not.toBeInTheDocument();
      expect(
        screen.queryByText("Failed to load more cards"),
      ).not.toBeInTheDocument();
      expect(screen.queryByText("All cards loaded")).not.toBeInTheDocument();
    });

    it("sets up IntersectionObserver on mount", () => {
      render(<CardGrid initialCards={INITIAL} initialHasMore={true} />);
      expect(window.IntersectionObserver).toHaveBeenCalledTimes(1);
      expect(mockObserve).toHaveBeenCalledTimes(1);
    });
  });

  describe("loading more cards", () => {
    it("calls fetchCards with page 2 on first scroll", async () => {
      mockFetchCards.mockResolvedValue({ cards: PAGE_2, hasMore: false });
      render(<CardGrid initialCards={INITIAL} initialHasMore={true} />);

      await act(async () => {
        triggerIntersection(true);
      });

      expect(mockFetchCards).toHaveBeenCalledWith(2, undefined);
    });

    it("increments the page number on subsequent loads", async () => {
      mockFetchCards
        .mockResolvedValueOnce({ cards: PAGE_2, hasMore: true })
        .mockResolvedValueOnce({ cards: [makeCard("g")], hasMore: false });
      render(<CardGrid initialCards={INITIAL} initialHasMore={true} />);

      await act(async () => {
        triggerIntersection(true);
      });
      await act(async () => {
        triggerIntersection(true);
      });

      expect(mockFetchCards).toHaveBeenNthCalledWith(1, 2, undefined);
      expect(mockFetchCards).toHaveBeenNthCalledWith(2, 3, undefined);
    });

    it("appends new cards to the existing grid", async () => {
      mockFetchCards.mockResolvedValue({ cards: PAGE_2, hasMore: false });
      render(<CardGrid initialCards={INITIAL} initialHasMore={true} />);

      await act(async () => {
        triggerIntersection(true);
      });

      expect(screen.getAllByTestId("card")).toHaveLength(6);
    });

    it("shows spinner while fetch is in progress", async () => {
      let resolve!: (v: { cards: CardSummary[]; hasMore: boolean }) => void;
      mockFetchCards.mockReturnValueOnce(
        new Promise((r) => {
          resolve = r;
        }),
      );
      render(<CardGrid initialCards={INITIAL} initialHasMore={true} />);

      await act(async () => {
        triggerIntersection(true);
      });

      expect(screen.getByTestId("loading-spinner")).toBeInTheDocument();

      // Resolve to avoid pending-state warnings from React after the test
      await act(async () => {
        resolve({ cards: [], hasMore: false });
      });
    });

    it("removes spinner after load completes", async () => {
      mockFetchCards.mockResolvedValue({ cards: PAGE_2, hasMore: true });
      render(<CardGrid initialCards={INITIAL} initialHasMore={true} />);

      await act(async () => {
        triggerIntersection(true);
      });

      expect(screen.queryByTestId("loading-spinner")).not.toBeInTheDocument();
    });

    it("shows 'All cards loaded' when the last page has been fetched", async () => {
      mockFetchCards.mockResolvedValue({ cards: PAGE_2, hasMore: false });
      render(<CardGrid initialCards={INITIAL} initialHasMore={true} />);

      await act(async () => {
        triggerIntersection(true);
      });

      expect(screen.getByText("All cards loaded")).toBeInTheDocument();
    });

    it("does not call fetchCards when isIntersecting is false", async () => {
      render(<CardGrid initialCards={INITIAL} initialHasMore={true} />);

      await act(async () => {
        triggerIntersection(false);
      });

      expect(mockFetchCards).not.toHaveBeenCalled();
    });
  });

  describe("error handling", () => {
    it("shows error message and retry button on fetch failure", async () => {
      mockFetchCards.mockRejectedValue(new Error("Network error"));
      render(<CardGrid initialCards={INITIAL} initialHasMore={true} />);

      await act(async () => {
        triggerIntersection(true);
      });

      expect(screen.getByText("Failed to load more cards")).toBeInTheDocument();
      expect(screen.getByText("Retry")).toBeInTheDocument();
    });

    it("removes spinner on fetch failure", async () => {
      mockFetchCards.mockRejectedValue(new Error("Network error"));
      render(<CardGrid initialCards={INITIAL} initialHasMore={true} />);

      await act(async () => {
        triggerIntersection(true);
      });

      expect(screen.queryByTestId("loading-spinner")).not.toBeInTheDocument();
    });

    it("keeps already-loaded cards visible after an error", async () => {
      mockFetchCards.mockRejectedValue(new Error("Network error"));
      render(<CardGrid initialCards={INITIAL} initialHasMore={true} />);

      await act(async () => {
        triggerIntersection(true);
      });

      expect(screen.getAllByTestId("card")).toHaveLength(3);
    });

    it("clears error and loads more cards when Retry is clicked", async () => {
      mockFetchCards
        .mockRejectedValueOnce(new Error("Network error"))
        .mockResolvedValueOnce({ cards: PAGE_2, hasMore: false });
      render(<CardGrid initialCards={INITIAL} initialHasMore={true} />);

      await act(async () => {
        triggerIntersection(true);
      });
      expect(screen.getByText("Failed to load more cards")).toBeInTheDocument();

      await act(async () => {
        fireEvent.click(screen.getByText("Retry"));
      });

      expect(
        screen.queryByText("Failed to load more cards"),
      ).not.toBeInTheDocument();
      expect(screen.getAllByTestId("card")).toHaveLength(6);
    });

    it("retries with the same page number that previously failed", async () => {
      mockFetchCards
        .mockRejectedValueOnce(new Error("fail"))
        .mockResolvedValueOnce({ cards: PAGE_2, hasMore: false });
      render(<CardGrid initialCards={INITIAL} initialHasMore={true} />);

      await act(async () => {
        triggerIntersection(true);
      });
      await act(async () => {
        fireEvent.click(screen.getByText("Retry"));
      });

      // Both calls should have requested page 2 — page counter must not advance on error
      expect(mockFetchCards).toHaveBeenNthCalledWith(1, 2, undefined);
      expect(mockFetchCards).toHaveBeenNthCalledWith(2, 2, undefined);
    });
  });

  describe("guard conditions", () => {
    it("does not double-fetch when sentinel fires again while already loading", async () => {
      let resolve!: (v: { cards: CardSummary[]; hasMore: boolean }) => void;
      mockFetchCards.mockReturnValueOnce(
        new Promise((r) => {
          resolve = r;
        }),
      );
      render(<CardGrid initialCards={INITIAL} initialHasMore={true} />);

      // First fire starts load; statusRef is synchronously set to "loading"
      await act(async () => {
        triggerIntersection(true);
      });
      // Second fire while loading — loadMore returns early
      await act(async () => {
        triggerIntersection(true);
      });

      expect(mockFetchCards).toHaveBeenCalledTimes(1);

      await act(async () => {
        resolve({ cards: [], hasMore: false });
      });
    });

    it("does not fetch after all pages are exhausted", async () => {
      mockFetchCards.mockResolvedValueOnce({ cards: PAGE_2, hasMore: false });
      render(<CardGrid initialCards={INITIAL} initialHasMore={true} />);

      await act(async () => {
        triggerIntersection(true);
      });
      expect(screen.getByText("All cards loaded")).toBeInTheDocument();

      await act(async () => {
        triggerIntersection(true);
      });

      expect(mockFetchCards).toHaveBeenCalledTimes(1);
    });

    it("does not fetch on intersection while in error state", async () => {
      mockFetchCards.mockRejectedValueOnce(new Error("fail"));
      render(<CardGrid initialCards={INITIAL} initialHasMore={true} />);

      await act(async () => {
        triggerIntersection(true);
      });
      expect(screen.getByText("Failed to load more cards")).toBeInTheDocument();

      await act(async () => {
        triggerIntersection(true);
      });

      expect(mockFetchCards).toHaveBeenCalledTimes(1);
    });

    it("does not fetch when initialHasMore is false and sentinel fires", async () => {
      render(<CardGrid initialCards={INITIAL} initialHasMore={false} />);

      await act(async () => {
        triggerIntersection(true);
      });

      expect(mockFetchCards).not.toHaveBeenCalled();
    });
  });

  describe("search", () => {
    beforeEach(() => {
      jest.useFakeTimers();
    });

    afterEach(() => {
      jest.useRealTimers();
    });

    it("renders the search input", () => {
      render(<CardGrid initialCards={INITIAL} initialHasMore={true} />);
      expect(screen.getByTestId("search-input")).toBeInTheDocument();
    });

    it("does not fetch before the debounce delay has elapsed", () => {
      render(<CardGrid initialCards={INITIAL} initialHasMore={true} />);

      fireEvent.change(screen.getByTestId("search-input"), {
        target: { value: "pikachu" },
      });

      expect(mockFetchCards).not.toHaveBeenCalled();
    });

    it("fetches from page 1 with the search term after debounce", async () => {
      mockFetchCards.mockResolvedValue({ cards: [], hasMore: false });
      render(<CardGrid initialCards={INITIAL} initialHasMore={true} />);

      fireEvent.change(screen.getByTestId("search-input"), {
        target: { value: "pikachu" },
      });

      await act(async () => {
        jest.advanceTimersByTime(300);
      });

      expect(mockFetchCards).toHaveBeenCalledWith(1, "pikachu");
    });

    it("replaces the card list instead of appending when a search is applied", async () => {
      mockFetchCards.mockResolvedValue({ cards: PAGE_2, hasMore: false });
      render(<CardGrid initialCards={INITIAL} initialHasMore={true} />);

      fireEvent.change(screen.getByTestId("search-input"), {
        target: { value: "pikachu" },
      });

      await act(async () => {
        jest.advanceTimersByTime(300);
      });

      expect(screen.getAllByTestId("card")).toHaveLength(PAGE_2.length);
      expect(screen.getByText("Card d")).toBeInTheDocument();
      expect(screen.queryByText("Card a")).not.toBeInTheDocument();
    });

    it("shows 'No cards found' when a search returns no results", async () => {
      mockFetchCards.mockResolvedValue({ cards: [], hasMore: false });
      render(<CardGrid initialCards={INITIAL} initialHasMore={true} />);

      fireEvent.change(screen.getByTestId("search-input"), {
        target: { value: "zzz" },
      });

      await act(async () => {
        jest.advanceTimersByTime(300);
      });

      expect(screen.getByText("No cards found")).toBeInTheDocument();
    });

    it("does not show 'No cards found' when all pages are loaded without a search", () => {
      render(<CardGrid initialCards={INITIAL} initialHasMore={false} />);
      expect(screen.queryByText("No cards found")).not.toBeInTheDocument();
      expect(screen.getByText("All cards loaded")).toBeInTheDocument();
    });
  });

  describe("cleanup", () => {
    it("disconnects the IntersectionObserver on unmount", () => {
      const { unmount } = render(
        <CardGrid initialCards={INITIAL} initialHasMore={true} />,
      );
      unmount();
      expect(mockDisconnect).toHaveBeenCalledTimes(1);
    });
  });
});
