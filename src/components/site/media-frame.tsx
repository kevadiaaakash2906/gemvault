import { LoopVideo } from "./loop-video";
import type { Media } from "@/lib/site-media";

/** Shows a spot's looping video, or its photo when there is no video. Fills its parent. */
export function MediaFrame({ media, className = "", eager }: { media: Media; className?: string; eager?: boolean }) {
  if (media.video) return <LoopVideo src={media.video} poster={media.image} className={`size-full object-cover ${className}`} />;
  // eslint-disable-next-line @next/next/no-img-element -- local files of unknown size; a plain img keeps them sharp without set dimensions
  return <img src={media.image} alt={media.alt ?? ""} className={`size-full object-cover ${className}`} loading={eager ? "eager" : "lazy"} decoding="async" />;
}
