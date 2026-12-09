import Image from "next/image";

export type NavigationStickerName = "nav-home" | "nav-components";

type PortfolioStickerName =
  | string
  | "work-open"
  | "work-closed"
  | NavigationStickerName;

export function PortfolioSticker({
  name,
  size = 64,
  className,
}: {
  name: PortfolioStickerName;
  size?: number | string;
  className?: string;
}) {
  const dimension = typeof size === "number" && Number.isInteger(size) ? size : 64;

  return (
    <Image
      alt=""
      src={`/images/portfolio-stickers/${name}.svg`}
      width={dimension}
      height={dimension}
      className={className}
      draggable={false}
      unoptimized
    />
  );
}
