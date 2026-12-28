import Image from "next/image";
import { cx } from "@/lib/cx";
import { type PhotoName, photos } from "@/lib/photos";

// A photo on the right side of a coloured area. It fades out to the left, so the text there
// stays on the plain colour. Decoration only, so screen readers skip it. The files are
// already small. The parent needs "relative" and "overflow-hidden".
export function Photo({ name, className }: { name: PhotoName; className?: string }) {
  return (
    <Image
      src={photos[name]}
      alt=""
      unoptimized
      loading="eager"
      className={cx(
        "pointer-events-none absolute inset-y-0 right-0 h-full w-2/3 object-cover mask-l-from-40% mask-l-to-100% dark:brightness-70",
        className
      )}
    />
  );
}
