import type { ItemPresentation } from "@/core/curriculum/presentation";

export function SourceImages({ meta }: { meta?: ItemPresentation }) {
  if (!meta?.images?.length) return null;
  return (
    <div className="grid gap-3 sm:grid-cols-2" aria-label="Hình minh họa giáo trình">
      {meta.images.map((img, n) => (
        <figure key={n} className="min-w-0 rounded-xl border border-slate-200 p-2">
          {/* eslint-disable-next-line @next/next/no-img-element -- verified local private image; never use public image optimizer */}
          <img
            src={img.src}
            alt={img.label}
            width={img.width}
            height={img.height}
            className="mx-auto h-auto max-w-full object-contain"
            loading="lazy"
          />
          <figcaption className="mt-1 text-center text-xs text-slate-600">{img.label}</figcaption>
        </figure>
      ))}
    </div>
  );
}
