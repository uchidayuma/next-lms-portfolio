export type SiteConfig = {
  name: string;
  description: string;
  url: string; // absolute, no trailing slash
  ogImage: string; // path or absolute URL
  creator?: string; // e.g., @twitter_handle
  links?: {
    twitter?: string;
    github?: string;
  };
};

function normalizeUrl(url: string) {
  return url.replace(/\/$/, "");
}

export const siteConfig: SiteConfig = {
  name: "Next LMS Portfolio",
  description: "A modern Learning Management System built with Next.js",
  url: normalizeUrl(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"),
  ogImage: "/og.svg",
  creator: undefined,
  links: {
    twitter: undefined,
    github: undefined,
  },
};
