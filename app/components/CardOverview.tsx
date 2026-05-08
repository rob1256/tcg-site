import { TYPE_COLOR_MAPPING } from "@/app/lib/mappings";
import type { CardSummary } from "@/app/lib/types";

interface CardOverviewProps {
  cardDetails: CardSummary;
}

const FALLBACK_TYPE = { color: "#94a3b8", glyph: "◎" };

export default function CardOverview({ cardDetails: card }: CardOverviewProps) {
  const primaryType = card.types?.[0];
  const typeStyle = primaryType
    ? (TYPE_COLOR_MAPPING[primaryType] ?? FALLBACK_TYPE)
    : FALLBACK_TYPE;

  return (
    <div className="relative w-full overflow-hidden flex flex-col gap-[4%] rounded-[14px] p-[6%] border border-slate-700 bg-slate-900 text-slate-100 cursor-pointer select-none transition-transform duration-200 hover:scale-[1.02]">
      {/* Header: stage/category + HP */}
      <div className="flex items-center justify-between gap-2">
        <span className="text-[0.6em] uppercase tracking-widest font-medium text-slate-500">
          {card.stage ?? card.category}
        </span>
        {card.hp != null && (
          <div className="flex items-baseline gap-0.5">
            <span className="text-[0.6em] text-slate-500">HP</span>
            <span className="text-[1em] font-semibold text-amber-100">
              {card.hp}
            </span>
          </div>
        )}
      </div>

      {/* Name + type badge */}
      <div className="flex items-center gap-2">
        {primaryType && (
          <div
            className="w-5 h-5 rounded-full flex items-center justify-center text-white text-[0.6em] shrink-0"
            style={{
              background: `radial-gradient(circle at 35% 30%, ${typeStyle.color}, #1e1b4b)`,
            }}
          >
            <span>{typeStyle.glyph}</span>
          </div>
        )}
        <div className="font-semibold text-[1.15em] truncate">{card.name}</div>
      </div>

      {/* Art window */}
      <div className="relative w-full aspect-2/3 rounded-lg overflow-hidden border border-slate-800 bg-slate-950">
        {card.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={card.imageUrl}
            alt={card.name}
            className="absolute inset-0 w-full h-full object-contain"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-[0.65em] text-slate-600">
            No image
          </div>
        )}
      </div>

      {/* Attacks */}
      {card.attacks && card.attacks.length > 0 && (
        <div className="flex flex-col gap-[3%]">
          {card.attacks.map((atk, i, arr) => (
            <div
              key={i}
              className={`flex items-center justify-between gap-[4%] pb-[2%]${i < arr.length - 1 ? " border-b border-slate-800" : ""}`}
            >
              <div className="flex items-center gap-[4%] min-w-0">
                {atk.cost && atk.cost.length > 0 && (
                  <div className="flex gap-px shrink-0">
                    {atk.cost.map((attackCostColorName, j) => {
                      const attackCostColorStyle =
                        TYPE_COLOR_MAPPING[attackCostColorName] ??
                        FALLBACK_TYPE;

                      return (
                        <div
                          key={j}
                          className="w-[0.55em] h-[0.55em] rounded-full"
                          style={{
                            background: attackCostColorStyle.color,
                            boxShadow: `0 0 4px ${attackCostColorStyle.color}80`,
                          }}
                        />
                      );
                    })}
                  </div>
                )}
                <span className="text-[0.8em] shrink-0">{atk.name}</span>
              </div>
              {atk.damage && (
                <span className="font-semibold text-[0.9em] text-amber-100 shrink-0">
                  {atk.damage}
                </span>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Price */}
      <div className="text-center text-[1em] text-slate-300">
        {card.price !== null && (
          <>
            <span>Market Average: </span>€ {card.price.amount.toFixed(2)}
          </>
        )}
        {card.price === null && <span>No pricing information found</span>}
      </div>

      {/* Footer: card ID + set/position */}
      <div className="flex items-center justify-between text-[0.55em] font-mono text-slate-500">
        <span>{card.id}</span>
        <span>
          {card.set.id} · {String(card.localId).padStart(3, "0")}/
          {String(card.set.cardCount.official).padStart(3, "0")}
        </span>
      </div>
    </div>
  );
}
