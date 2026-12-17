/** Simple outline drawings of diamond shapes, used on the public website. */
export const SHAPE_NAMES = ["Round", "Oval", "Pear", "Marquise", "Emerald", "Radiant", "Cushion", "Princess", "Heart"] as const;
export type ShapeName = (typeof SHAPE_NAMES)[number];

export function ShapeIcon({ shape, className }: { shape: ShapeName; className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" aria-hidden>
      {shape === "Round" && (
        <>
          <circle cx="32" cy="32" r="26" />
          <polygon points="32,14 44.7,19.3 50,32 44.7,44.7 32,50 19.3,44.7 14,32 19.3,19.3" />
          <path d="M32 6v8M50.4 13.6l-5.7 5.7M58 32h-8M50.4 50.4l-5.7-5.7M32 58v-8M13.6 50.4l5.7-5.7M6 32h8M13.6 13.6l5.7 5.7" />
        </>
      )}
      {shape === "Oval" && (
        <>
          <ellipse cx="32" cy="32" rx="19" ry="27" />
          <ellipse cx="32" cy="32" rx="9" ry="14" />
          <path d="M32 5v13M32 46v13M13 32h10M41 32h10" />
        </>
      )}
      {shape === "Pear" && (
        <>
          <path d="M32 5C42 18 51 31 51 41a19 19 0 0 1-38 0C13 31 22 18 32 5Z" />
          <path d="M32 22c5 6 9 12 9 18a9 9 0 0 1-18 0c0-6 4-12 9-18Z" />
          <path d="M32 5v17M13 41h10M41 41h10" />
        </>
      )}
      {shape === "Marquise" && (
        <>
          <path d="M32 4Q58 32 32 60Q6 32 32 4Z" />
          <path d="M32 18Q44 32 32 46Q20 32 32 18Z" />
          <path d="M32 4v14M32 46v14" />
        </>
      )}
      {shape === "Emerald" && (
        <>
          <polygon points="20,5 44,5 51,12 51,52 44,59 20,59 13,52 13,12" />
          <polygon points="23,13 41,13 44,16 44,48 41,51 23,51 20,48 20,16" />
          <rect x="26" y="20" width="12" height="24" />
        </>
      )}
      {shape === "Radiant" && (
        <>
          <polygon points="20,5 44,5 51,12 51,52 44,59 20,59 13,52 13,12" />
          <path d="M20 5l12 27-19-20M44 5L32 32l19-20M20 59l12-27-19 20M44 59L32 32l19 20" />
        </>
      )}
      {shape === "Cushion" && (
        <>
          <rect x="7" y="7" width="50" height="50" rx="15" />
          <rect x="19" y="19" width="26" height="26" rx="7" />
          <path d="M11 11l8 8M53 11l-8 8M11 53l8-8M53 53l-8-8" />
        </>
      )}
      {shape === "Princess" && (
        <>
          <rect x="8" y="8" width="48" height="48" />
          <rect x="20" y="20" width="24" height="24" transform="rotate(45 32 32)" />
          <path d="M8 8l48 48M56 8L8 56" />
        </>
      )}
      {shape === "Heart" && (
        <>
          <path d="M32 57C16 44 6 34 6 22A13 13 0 0 1 32 16a13 13 0 0 1 26 6c0 12-10 22-26 35Z" />
          <path d="M32 44c-7-6-12-11-12-17a6 6 0 0 1 12-2 6 6 0 0 1 12 2c0 6-5 11-12 17Z" />
        </>
      )}
    </svg>
  );
}
