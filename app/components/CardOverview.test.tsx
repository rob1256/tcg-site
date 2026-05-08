import "@testing-library/jest-dom";
import { render, screen } from "@testing-library/react";

import type { CardSummary } from "@/app/lib/types";
import CardOverview from "./CardOverview";

function makeCard(overrides: object = {}): CardSummary {
  return {
    id: "swsh3-136",
    localId: "136",
    name: "Pikachu",
    category: "Pokemon",
    stage: undefined,
    types: ["Lightning"],
    hp: 60,
    imageUrl: "https://assets.tcgdex.net/card/high.webp",
    attacks: [],
    set: {
      id: "swsh3",
      cardCount: { official: 189 },
    },
    ...overrides,
  } as unknown as CardSummary;
}

describe("CardOverview", () => {
  describe("header", () => {
    it("shows stage when present", () => {
      render(<CardOverview cardDetails={makeCard({ stage: "Stage 2" })} />);
      expect(screen.getByText("Stage 2")).toBeInTheDocument();
    });

    it("shows category when stage is absent", () => {
      render(
        <CardOverview
          cardDetails={makeCard({ stage: undefined, category: "Trainer" })}
        />,
      );
      expect(screen.getByText("Trainer")).toBeInTheDocument();
    });

    it("shows HP badge when hp is set", () => {
      render(<CardOverview cardDetails={makeCard({ hp: 120 })} />);
      expect(screen.getByText("120")).toBeInTheDocument();
      expect(screen.getByText("HP")).toBeInTheDocument();
    });

    it("hides HP badge when hp is undefined", () => {
      render(<CardOverview cardDetails={makeCard({ hp: undefined })} />);
      expect(screen.queryByText("HP")).not.toBeInTheDocument();
    });
  });

  describe("type badge", () => {
    it("renders glyph for a known type", () => {
      render(<CardOverview cardDetails={makeCard({ types: ["Fire"] })} />);
      expect(screen.getByText("◬")).toBeInTheDocument();
    });

    it("only renders the primary (first) type glyph when multiple types are present", () => {
      render(
        <CardOverview
          cardDetails={makeCard({ types: ["Water", "Fighting"] })}
        />,
      );
      expect(screen.getByText("≋")).toBeInTheDocument(); // Water
      expect(screen.queryByText("✊")).not.toBeInTheDocument(); // Fighting not shown
    });

    it("renders fallback glyph when type is not in the mapping", () => {
      render(
        <CardOverview cardDetails={makeCard({ types: ["UnknownType"] })} />,
      );
      expect(screen.getByText("◎")).toBeInTheDocument(); // FALLBACK_TYPE glyph
    });

    it("renders no type badge when card has no types", () => {
      render(<CardOverview cardDetails={makeCard({ types: undefined })} />);
      expect(screen.queryByText("⚡")).not.toBeInTheDocument(); // Lightning glyph absent
    });
  });

  describe("image", () => {
    it("renders card image with correct src and alt text", () => {
      render(<CardOverview cardDetails={makeCard()} />);
      const img = screen.getByRole("img");
      expect(img).toHaveAttribute(
        "src",
        "https://assets.tcgdex.net/card/high.webp",
      );
      expect(img).toHaveAttribute("alt", "Pikachu");
    });

    it("shows no-image fallback when imageUrl is null", () => {
      render(<CardOverview cardDetails={makeCard({ imageUrl: null })} />);
      expect(screen.queryByRole("img")).not.toBeInTheDocument();
      expect(screen.getByText("No image")).toBeInTheDocument();
    });
  });

  describe("attacks", () => {
    it("renders nothing for attacks when the list is empty", () => {
      render(<CardOverview cardDetails={makeCard({ attacks: [] })} />);
      expect(screen.queryByText("Thunderbolt")).not.toBeInTheDocument();
    });

    it("renders attack name and damage", () => {
      render(
        <CardOverview
          cardDetails={makeCard({
            attacks: [{ name: "Thunderbolt", cost: [], damage: 90 }],
          })}
        />,
      );
      expect(screen.getByText("Thunderbolt")).toBeInTheDocument();
      expect(screen.getByText("90")).toBeInTheDocument();
    });

    it("hides damage span when attack has no damage value", () => {
      const { container } = render(
        <CardOverview
          cardDetails={makeCard({
            hp: undefined,
            attacks: [{ name: "Tail Whip", cost: [] }],
          })}
        />,
      );
      // With no hp and no damage there should be no amber-100 elements
      expect(container.querySelectorAll(".text-amber-100")).toHaveLength(0);
    });

    it("renders one cost dot per cost entry", () => {
      const { container } = render(
        <CardOverview
          cardDetails={makeCard({
            attacks: [{ name: "Blaze", cost: ["Fire", "Fire"], damage: 60 }],
          })}
        />,
      );
      const costContainer = container.querySelector(".gap-px");
      expect(costContainer?.children).toHaveLength(2);
    });

    it("renders no cost container when attack cost is empty", () => {
      const { container } = render(
        <CardOverview
          cardDetails={makeCard({
            attacks: [{ name: "Splash", cost: [] }],
          })}
        />,
      );
      expect(container.querySelector(".gap-px")).not.toBeInTheDocument();
    });

    it("renders a cost dot for an unrecognised cost type using the fallback style", () => {
      const { container } = render(
        <CardOverview
          cardDetails={makeCard({
            attacks: [{ name: "Splash", cost: ["UnknownType"] }],
          })}
        />,
      );
      const costContainer = container.querySelector(".gap-px");
      expect(costContainer?.children).toHaveLength(1);
    });

    it("adds a border separator after each attack except the last", () => {
      const { container } = render(
        <CardOverview
          cardDetails={makeCard({
            attacks: [
              { name: "Thunderbolt", cost: ["Lightning"], damage: 90 },
              { name: "Quick Attack", cost: [], damage: 10 },
            ],
          })}
        />,
      );
      expect(container.querySelectorAll(".border-b")).toHaveLength(1);
    });

    it("renders no separators when there is only one attack", () => {
      const { container } = render(
        <CardOverview
          cardDetails={makeCard({
            attacks: [{ name: "Thunderbolt", cost: ["Lightning"], damage: 90 }],
          })}
        />,
      );
      expect(container.querySelectorAll(".border-b")).toHaveLength(0);
    });
  });

  describe("price", () => {
    it("shows formatted market average when price is present", () => {
      render(
        <CardOverview
          cardDetails={makeCard({ price: { amount: 2.5, currency: "EUR" } })}
        />,
      );
      expect(screen.getByText("Market Average: € 2.50")).toBeInTheDocument();
    });

    it("shows no-pricing message when price is null", () => {
      render(<CardOverview cardDetails={makeCard({ price: null })} />);
      expect(
        screen.getByText("No pricing information found"),
      ).toBeInTheDocument();
    });

    it("shows neither price nor no-pricing message when price is undefined", () => {
      render(<CardOverview cardDetails={makeCard({ price: undefined })} />);
      expect(screen.queryByText(/Market Average/)).not.toBeInTheDocument();
      expect(
        screen.queryByText("No pricing information found"),
      ).not.toBeInTheDocument();
    });
  });

  describe("footer", () => {
    it("renders the card id", () => {
      render(<CardOverview cardDetails={makeCard({ id: "xy1-25" })} />);
      expect(screen.getByText("xy1-25")).toBeInTheDocument();
    });

    it("pads localId and official count to three digits", () => {
      render(
        <CardOverview
          cardDetails={makeCard({
            localId: "5",
            set: { id: "swsh3", cardCount: { official: 9 } },
          })}
        />,
      );
      const setPosition = screen.getByText(/005/);
      expect(setPosition).toHaveTextContent("005");
      expect(setPosition).toHaveTextContent("009");
    });

    it("does not pad numbers that are already three digits", () => {
      render(
        <CardOverview
          cardDetails={makeCard({
            localId: "136",
            set: { id: "swsh3", cardCount: { official: 189 } },
          })}
        />,
      );
      // Target the set-position span (contains the N/N pattern) to avoid
      // matching the card ID span which also contains '136'
      const setPosition = screen.getByText(
        (content, element) =>
          element?.tagName === "SPAN" && /\d{3}\/\d{3}/.test(content),
      );
      expect(setPosition).toHaveTextContent("136");
      expect(setPosition).toHaveTextContent("189");
    });

    it("renders set id in footer", () => {
      render(
        <CardOverview
          cardDetails={makeCard({
            set: { id: "base1", cardCount: { official: 102 } },
          })}
        />,
      );
      expect(screen.getByText(/base1/)).toBeInTheDocument();
    });
  });
});
