import type { ReactNode } from "react";
import { Depth } from "./Depth";
import { cx } from "@/lib/cx";
import type { PhotoName } from "@/lib/photos";
import { Photo } from "./Photo";
import { StudyPattern } from "./StudyPattern";

// The top of a page, like the one of the start page: text on a light green area with round
// shapes, and a photo with a round edge beside it. The photo is above the text where there
// is little room. "className" sets the padding and the height of the text.
export function PhotoBand({
  photo,
  outside,
  className,
  children,
}: {
  photo: PhotoName;
  // Classes for the place of the whole band
  outside?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Depth className={cx("@container relative overflow-hidden bg-accent-soft", outside)}>
      <div aria-hidden className="absolute inset-0 @max-2xl:hidden">
        <div className="curve-left absolute inset-y-0 right-0 left-[24%] depth bg-surface/60 [--depth-y:0px] [--depth:-18px] [--in:9rem] [--turn:35%]" />
        <div className="curve-left absolute inset-y-0 right-0 left-[38%] depth bg-surface [--depth-y:0px] [--depth:-10px] [--in:8rem] [--turn:62%]" />
      </div>
      <StudyPattern moving className="text-accent/8" />

      <div className="relative h-28 @2xl:absolute @2xl:inset-y-0 @2xl:right-0 @2xl:left-[58%] @2xl:h-auto">
        <div aria-hidden className="depth curve-down absolute inset-0 bg-gold [--depth-y:0px] [--depth:5px] [--in:5.5rem] [--turn:78%] @2xl:-left-4 @2xl:curve-left" />
        <div aria-hidden className="depth curve-down absolute inset-0 bg-deep [--depth-y:0px] [--depth:-4px] [--in:6.5rem] [--turn:34%] @2xl:-left-3.5 @2xl:curve-left" />
        <div className="curve-down absolute inset-0 overflow-hidden [--in:6rem] [--turn:56%] @max-2xl:bottom-2 @2xl:curve-left">
          <Photo name={photo} className="depth size-full scale-107 animate-settle [--depth-y:-5px] [--depth:-16px]" />
        </div>
      </div>

      <div className={cx("relative flex flex-col justify-center @2xl:w-[55%]", className)}>{children}</div>
    </Depth>
  );
}
