import { SharedCollectibleView } from "@/components/cards/SharedCollectibleView";

export const metadata = {
  title: "Shared Collectible Card · Coffee Brew Lab",
  description:
    "View a coffee origin, process, or varietal collectible trading card.",
};

export default async function SharedCollectiblePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ v?: string }>;
}) {
  const { id } = await params;
  const { v } = await searchParams;
  return <SharedCollectibleView cardId={id} variantPreview={v} />;
}
