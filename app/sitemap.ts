import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/utils";

const routes = [
  "",
  "/services",
  "/pricing",
  "/flight-request",
  "/visa-assistance",
  "/consultation",
  "/flights/search",
  "/hotels",
  "/travel-advisor",
  "/about",
  "/contact",
  "/blog",
  "/portal/login",
  "/privacy-policy",
  "/terms-of-service",
  "/cookie-policy",
  "/refund-policy"
];

export default function sitemap(): MetadataRoute.Sitemap {
  return routes.map((route) => ({
    url: siteUrl(route),
    lastModified: new Date(),
    changeFrequency: "weekly",
    priority: route === "" ? 1 : 0.8
  }));
}
