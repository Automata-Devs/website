import type { MetadataRoute } from "next";
import { projects, site } from "@/lib/site";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["", "/projects", ...projects.map(({ slug }) => `/projects/${slug}`), "/news", "/about", "/join", "/support", "/staff", "/roles", "/appeals", "/status", "/impressum", "/privacy", "/terms"].map((path) => ({ url: site.url + path }));
}
