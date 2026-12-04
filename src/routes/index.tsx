import { createFileRoute } from "@tanstack/react-router";
import { CropInventoryPage } from "@/components/crops/CropInventoryPage";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "My Crops | Kisan Portal" },
      { name: "description", content: "Manage farmer crop records, harvest details, storage status, and custom batch fields in the Kisan Portal." },
      { property: "og:title", content: "My Crops | Kisan Portal" },
      { property: "og:description", content: "Manage crop inventory and harvest records in the Kisan Portal." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: CropInventoryPage,
});
