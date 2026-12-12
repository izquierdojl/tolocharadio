import { Play, Radio } from "lucide-react";
import { toast } from "sonner";
import type { Station } from "../lib/types.js";
import { formatAbsoluteDate, timeAgo } from "../lib/time.js";
import { usePlayerStore } from "../stores/player.js";
import { FavoriteButton } from "./FavoriteButton.js";
import { SierraEmblem } from "./SierraEmblem.js";
import { badge } from "./uiClasses.js";

export function StationCard({ station, isEditing = false, playedAt }: { station: Station; isEditing?: boolean; playedAt?: number }) {
  const play = usePlayerStore((s) => s.play);
  const isPlaying = usePlayerStore((s) => s.isPlaying && s.station?.id === station.id);

  return (
    <article className={`group relative flex flex-col overflow-hidden rounded-2xl border border-line bg-surface-raised transition-all duration-200 hover:-translate-y-0.5 hover:border-pine-600 hover:shadow-xl hover:shadow-black/30 focus-within:-translate-y-0.5 ${isEditing ? "editing-border" : ""}`}>
      <div className="relative aspect-video w-full overflow-hidden bg-surface-soft">
        {station.isCustom ? (
          <div className="flex size-full items-center justify-center bg-gradient-to-br from-pine-600 to-pine-800">
            <SierraEmblem className="size-24 rounded-2xl" />
          </div>
        ) : station.favicon ? (
          <img
            src={station.favicon}
            alt=""
            loading="lazy"
            onError={(e) => {
              (e.target as HTMLImageElement).style.display = "none";
            }}
            className="size-full object-contain p-6 transition-transform duration-200 group-hover:scale-105"
          />
        ) : (
          <div className="flex size-full items-center justify-center bg-gradient-to-br from-pine-700 to-pine-900">
            <Radio className="size-8 text-pine-400" />
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-pine-950/45 via-transparent to-transparent" />
        {!isEditing && (
          <button
            type="button"
            onClick={() => {
              play(station);
              toast.dismiss();
            }}
            title={isPlaying ? `Sonando: ${station.name}` : `Reproducir ${station.name}`}
            aria-label={isPlaying ? `Sonando: ${station.name}` : `Reproducir ${station.name}`}
            className={`absolute bottom-2 left-2 flex size-11 items-center justify-center rounded-full shadow-lg transition-transform duration-150 active:scale-95 hover:scale-105 ${
              isPlaying
                ? "bg-ochre-500 text-pine-950"
                : "bg-black/50 text-pine-100"
            }`}
          >
            {isPlaying ? (
              <span aria-hidden="true" className="flex h-3.5 items-end gap-0.5">
                <span className="eq-bar h-full bg-pine-950" style={{ animationDelay: "0ms" }} />
                <span className="eq-bar h-full bg-pine-950" style={{ animationDelay: "200ms" }} />
                <span className="eq-bar h-full bg-pine-950" style={{ animationDelay: "400ms" }} />
              </span>
            ) : (
              <Play className="ml-0.5 size-4" />
            )}
          </button>
        )}
        {!isEditing && (
          <div className="absolute right-2 top-2">
            <FavoriteButton station={station} />
          </div>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-1 p-3">
        <h3 className="truncate font-semibold text-foreground" title={station.name}>
          {station.name}
        </h3>
        <p className="truncate text-xs text-muted">
          {[station.country, station.language].filter(Boolean).join(" · ") || "Emisora"}
        </p>
        <div className="mt-1 flex flex-wrap items-center gap-1">
          {station.tags.slice(0, 3).map((tag) => (
            <span key={tag} className={badge}>
              {tag}
            </span>
          ))}
          {station.bitrate ? (
            <span className="ml-auto text-xs text-faint">{station.bitrate} kbps</span>
          ) : null}
        </div>
        {playedAt != null && (
          <span className="mt-1 text-xs text-faint" title={formatAbsoluteDate(playedAt)}>
            {timeAgo(playedAt)}
          </span>
        )}
      </div>
    </article>
  );
}