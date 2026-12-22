"use client";

import { useState, type ComponentProps } from "react";
import Image from "next/image";
import clsx from "clsx";

/** Shimmers (see .photo-wait in globals.css) until the picture has arrived, or has failed to. */
function useWait() {
  const [done, setDone] = useState(false);
  const finish = () => setDone(true);
  return {
    wait: !done && "photo-wait",
    // A picture the browser already has can finish before React is listening, so that is checked too.
    events: { onLoad: finish, onError: finish, ref: (el: HTMLImageElement | null) => { if (el?.complete) finish(); } },
  };
}

/** A plain <img>, for photos from private storage. */
export function LoadingPhoto({ className, alt, ...props }: ComponentProps<"img">) {
  const { wait, events } = useWait();
  // eslint-disable-next-line @next/next/no-img-element
  return <img alt={alt} {...props} {...events} className={clsx(className, wait)} />;
}

/** next/image, for the website's own photos. */
export function LoadingImage({ className, alt, ...props }: ComponentProps<typeof Image>) {
  const { wait, events } = useWait();
  return <Image alt={alt} {...props} {...events} className={clsx(className, wait)} />;
}
