import type { MetadataRoute } from "next";
export default function manifest(): MetadataRoute.Manifest { return { name: "Green Valley Dairy", short_name: "Dairy", description: "Dairy farm sales and purchase register", start_url: "/", display: "standalone", background_color: "#f6f8f6", theme_color: "#17623e", icons: [] }; }
