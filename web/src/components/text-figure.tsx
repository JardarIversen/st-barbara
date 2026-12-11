import Image from "next/image";
import { urlForImage } from "@/sanity/image";

type FigureImage = { _key: string; asset?: { _ref?: string }; alt?: string };

type FigureValue = {
  images?: FigureImage[];
  paired?: boolean;
  caption?: string;
};

export default function TextFigure({ value }: { value: FigureValue }) {
  const paired = value.paired && (value.images?.length ?? 0) > 1;
  const images = (value.images ?? [])
    .map((image) => {
      const ref = image.asset?._ref;
      // Sanity image references include their intrinsic dimensions, including in translations.
      const dimensions = ref?.match(
        /^image-[a-zA-Z0-9]+-(\d+)x(\d+)-[a-zA-Z0-9]+$/,
      );
      if (!ref || !dimensions) return null;
      const alt = image.alt ?? "";
      const width = Number(dimensions[1]);
      const height = Number(dimensions[2]);
      return (
        <Image
          key={image._key}
          alt={alt}
          width={width}
          height={height}
          src={urlForImage({ assetRef: ref, alt })
            .width(Math.min(width, 1440))
            .fit("max")
            .auto("format")
            .url()}
          sizes={
            paired
              ? "(min-width: 640px) 352px, 95vw"
              : "(min-width: 768px) 720px, 95vw"
          }
          className="mx-auto h-auto max-h-[85svh] w-auto max-w-full rounded-sm object-contain"
        />
      );
    })
    .filter(Boolean);
  if (!images.length) return null;
  return (
    <figure className="my-8">
      <div
        className={`grid items-start gap-3 ${paired ? "sm:grid-cols-2" : ""}`}
      >
        {images}
      </div>
      {value.caption && (
        <figcaption className="mt-2 text-sm leading-relaxed text-muted-foreground">
          {value.caption}
        </figcaption>
      )}
    </figure>
  );
}
