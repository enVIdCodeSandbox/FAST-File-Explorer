import { OG_ALT, OG_SIZE, renderOgCard } from "@/components/OgCard";

export const dynamic = "force-static";
export const alt = OG_ALT;
export const size = OG_SIZE;
export const contentType = "image/png";

export default function Image() {
  return renderOgCard();
}
