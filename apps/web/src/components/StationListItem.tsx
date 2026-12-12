import { Play, Radio } from "lucide-react";
import { toast } from "sonner";
import type { Station } from "../lib/types.js";
import { formatAbsoluteDate, timeAgo } from "../lib/time.js";
import { usePlayerStore } from "../stores/player.js";
import { FavoriteButton } from "./FavoriteButton.js";
import { SierraEmblem } from "./SierraEmblem.js";
import { badge } from "./uiClasses.js";

export function StationListItem({ station, isEditing = false, playedAt }: { station: Station; isEditing?: boolean; playedAt?: number }) {
  const play = usePlayerStore((s) => s.play);
  const isPlaying = usePlayerStore((s) => s.isPlaying && s.station?.id === station.id);

  return (
    <article className={`group flex items-center gap-3 rounded-xl border border-line bg-surface-raised p-2.5 transition-all duration-200 hover:-translate-y-px hover:border-pine-600 hover:bg-surface-soft focus-within:border-pine-600 ${isEditing ? "editing-border" : ""}`}>
      <div className="relative flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-surface-soft">
        {station.isCustom ? (
          <SierraEmblem className="size-9 rounded-md" />
        ) : station.favicon ? (
          <img
            src={station.favicon}
            alt=""
            loading="lazy"
            onError={(e) => {
              (e.target as HTMLImageElement).style.display = "none";
            }}
            className="size-full object-contain p-1.5"
          />
        ) : (
          <Radio className="size-5 text-pine-400" />
        )}
        {!isEditing && (
          <button
            type="button"
            onClick={() => {
              play(station);
              toast.dismiss();
            }}
            title={isPlaying ? `Sonando: ${station.name}` : `Reproducir ${station.name}`}
            aria-label={isPlaying ? `Sonando: ${station.name}` : `Reproducir ${station.name}`}
            className={`absolute inset-0 flex items-center justify-center transition-all duration-150 active:scale-[0.98] ${
              isPlaying
                ? "bg-pine-950/50 text-ochre-500"
                : "bg-black/40 text-pine-100"
            }`}
          >
            {isPlaying ? (
              <span aria-hidden="true" className="flex h-3.5 items-end gap-0.5">
                <span className="eq-bar h-full bg-ochre-400" style={{ animationDelay: "0ms" }} />
                <span className="eq-bar h-full bg-ochre-400" style={{ animationDelay: "200ms" }} />
                <span className="eq-bar h-full bg-ochre-400" style={{ animationDelay: "400ms" }} />
              </span>
            ) : (
              <Play className="size-5" />
            )}
          </button>
        )}
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <h3 className="truncate font-semibold text-foreground" title={station.name}>
          {station.name}
        </h3>
        <p className="truncate text-xs text-muted">
          {[station.country, station.language].filter(Boolean).join(" · ") || "Emisora"}
        </p>
        {playedAt != null && (
          <span className="text-xs text-faint" title={formatAbsoluteDate(playedAt)}>
            {timeAgo(playedAt)}
          </span>
        )}
        <div className="flex flex-wrap items-center gap-1">
          {station.tags.slice(0, 3).map((tag) => (
            <span key={tag} className={badge}>
              {tag}
            </span>
          ))}
        </div>
      </div>

      {station.bitrate ? (
        <span className="hidden text-xs text-faint sm:inline">{station.bitrate} kbps</span>
      ) : null}
      {!isEditing && <FavoriteButton station={station} />}
    </article>
  );
}