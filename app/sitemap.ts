import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/utils";
import { policies } from "@/lib/policies";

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
  "/policies",
  ...policies.map((policy) => `/policies/${policy.slug}`)
];

export default function sitemap(): MetadataRoute.Sitemap {
  return routes.map((route) => ({
    url: siteUrl(route),
    lastModified: new Date(),
    changeFrequency: "weekly",
    priority: route === "" ? 1 : 0.8
  }));
}
