import Image from "next/image";
import { cx } from "@/lib/cx";
import { type PhotoName, photos } from "@/lib/photos";

// A clear photo, without a fade or a colour over it: put the text next to it or below it,
// not on it. Give it a size with "className". Decoration only, so screen readers skip it.
// The files are already small.
export function Photo({ name, lazy, className }: { name: PhotoName; lazy?: boolean; className?: string }) {
  return (
    <Image
      src={photos[name]}
      alt=""
      unoptimized
      loading={lazy ? "lazy" : "eager"}
      className={cx("pointer-events-none object-cover dark:brightness-85", className)}
    />
  );
}
