/**
 * What a catalogue tile can show, in order, as positions in the design's media: its usual picture first, then the rest.
 * The first is null when that picture is not one of the media (a video's still, or no picture at all).
 */
export function tileViews(media: readonly { url: string }[], still: string | null): (number | null)[] {
  const at = still === null ? -1 : media.findIndex((m) => m.url === still);
  return [at < 0 ? null : at, ...media.map((_, n) => n).filter((n) => n !== at)];
}
