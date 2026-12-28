import Image, { type StaticImageData } from "next/image";
import { cx } from "@/lib/cx";

// A picture of the app that follows the theme. The browser only loads the one it shows.
export function AppPicture({
  light,
  dark,
  alt,
  eager,
  className,
}: {
  light: StaticImageData;
  dark: StaticImageData;
  alt: string;
  // For a picture that is visible soon
  eager?: boolean;
  className?: string;
}) {
  return (
    <>
      <Image src={light} alt={alt} unoptimized loading={eager ? "eager" : "lazy"} className={cx("h-auto w-full dark:hidden", className)} />
      <Image src={dark} alt={alt} unoptimized className={cx("hidden h-auto w-full dark:block", className)} />
    </>
  );
}
