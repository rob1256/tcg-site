"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { fetchCards } from "@/app/lib/actions/fetchCards";
import type { CardSummary } from "@/app/lib/types";

import CardOverview from "./CardOverview";
import LoadingSpinner from "./LoadingSpinner";

type Status = "idle" | "loading" | "error" | "exhausted";

interface Props {
  initialCards: CardSummary[];
  initialHasMore: boolean;
}

export default function CardGrid({ initialCards, initialHasMore }: Props) {
  const [cards, setCards] = useState(initialCards);
  const [status, setStatus] = useState<Status>(
    initialHasMore ? "idle" : "exhausted",
  );

  // Refs keep loadMore's closure fresh without causing re-renders
  const pageRef = useRef(1);
  const statusRef = useRef<Status>(initialHasMore ? "idle" : "exhausted");

  const sentinelRef = useRef<HTMLDivElement>(null);

  // Load more function that also handles status updates
  const loadMore = useCallback(async () => {
    if (statusRef.current !== "idle") return;
    statusRef.current = "loading";
    setStatus("loading");
    try {
      const { cards: next, hasMore } = await fetchCards(pageRef.current + 1);
      pageRef.current += 1;
      setCards((prev) => [...prev, ...next]);
      const nextStatus: Status = hasMore ? "idle" : "exhausted";
      statusRef.current = nextStatus;
      setStatus(nextStatus);
    } catch {
      statusRef.current = "error";
      setStatus("error");
    }
  }, []);

  // Retry callback for if there is an error lazy-loading
  const retry = useCallback(() => {
    statusRef.current = "idle";
    setStatus("idle");
    loadMore();
  }, [loadMore]);

  // Setup observer for when sentinel div comes into view for lazy-loading
  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) loadMore();
      },
      { rootMargin: "300px" },
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [loadMore]);

  return (
    <div>
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
        {cards.map((card) => (
          <CardOverview key={card.id} cardDetails={card} />
        ))}
      </div>

      {status === "loading" && <LoadingSpinner />}

      {status === "error" && (
        <div className="flex flex-col items-center gap-3 py-8 text-slate-400">
          <p className="text-sm">Failed to load more cards</p>
          <button
            onClick={retry}
            className="text-sm px-4 py-2 rounded-md border border-slate-700 hover:border-slate-500 transition-colors cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {status === "exhausted" && (
        <p className="py-8 text-center text-sm font-mono text-slate-600">
          All cards loaded
        </p>
      )}

      {/* Invisible sentinel — IntersectionObserver fires when this enters the viewport */}
      <div ref={sentinelRef} className="h-px" aria-hidden="true" />
    </div>
  );
}
