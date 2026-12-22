import type { Portfolio, Project } from "../shared/types";

export interface PageMeta {
  title: string;
  description: string;
  url: string;
  image: string | null;
  imageAlt: string;
}

const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

const plain = (value: string) => value.replaceAll("**", "");

/** Search engines show ~155 characters of a description: cut at a word boundary. */
const clip = (value: string, max = 155) =>
  value.length <= max ? value : `${value.slice(0, value.lastIndexOf(" ", max - 1)).replace(/[\s,.;:—-]+$/, "")}…`;

const absolute = (site: string, key: string | null) =>
  key ? (/^https?:\/\//.test(key) ? key : `${site}/media/${key}`) : null;

export function homeMeta(portfolio: Portfolio, site: string): PageMeta {
  const { profile } = portfolio;
  return {
    title: `${profile.firstName} ${profile.lastName} — ${profile.role}`,
    description: clip(`${profile.fullName} — ${profile.role}. ${plain(profile.tagline)} ${plain(profile.intro)}`),
    url: `${site}/`,
    image: absolute(site, profile.ogImage),
    imageAlt: `${profile.firstName} ${profile.lastName}, ${profile.role}`,
  };
}

export function projectMeta(portfolio: Portfolio, project: Project, site: string): PageMeta {
  const { profile } = portfolio;
  return {
    title: `${project.name} — ${profile.firstName} ${profile.lastName}`,
    description: clip(plain(`${project.tagline} ${project.summary}`)),
    url: `${site}/work/${project.slug}`,
    image: absolute(site, project.cover),
    imageAlt: project.coverAlt,
  };
}

function personSchema(portfolio: Portfolio, site: string) {
  const { profile, socials, education } = portfolio;
  return {
    "@context": "https://schema.org",
    "@type": "Person",
    name: profile.fullName,
    alternateName: `${profile.firstName} ${profile.lastName}`,
    jobTitle: profile.role,
    url: `${site}/`,
    image: absolute(site, profile.portrait),
    email: `mailto:${profile.email}`,
    address: { "@type": "PostalAddress", addressLocality: profile.location },
    worksFor: { "@type": "Organization", name: profile.currentCompany },
    alumniOf: education.map((e) => ({ "@type": "CollegeOrUniversity", name: e.school })),
    sameAs: socials.map((s) => s.url),
  };
}

function projectSchema(portfolio: Portfolio, project: Project, site: string) {
  return {
    "@context": "https://schema.org",
    "@type": "CreativeWork",
    name: project.name,
    headline: plain(project.tagline),
    description: plain(project.summary),
    url: `${site}/work/${project.slug}`,
    image: absolute(site, project.cover),
    author: { "@type": "Person", name: portfolio.profile.fullName, url: `${site}/` },
  };
}

/**
 * Plain-HTML version of the page inside #root: crawlers and no-JS readers get the real text and
 * links to every case study. React replaces it on mount.
 */
function fallbackContent(portfolio: Portfolio, project: Project | null) {
  const { profile, projects, socials } = portfolio;
  const e = (value: string) => escapeHtml(plain(value));
  const focus = project
    ? `<article><h2>${e(project.name)}</h2><p>${e(project.tagline)}</p><p>${e(project.summary)}</p></article>`
    : "";
  return [
    `<main><h1>${e(`${profile.firstName} ${profile.lastName}`)} — ${e(profile.role)}</h1>`,
    `<p>${e(profile.tagline)} ${e(profile.intro)}</p><p>${e(profile.summary)}</p>`,
    focus,
    `<h2>Work</h2><ul>${projects.map((p) => `<li><a href="/work/${encodeURIComponent(p.slug)}">${e(p.name)}</a> — ${e(p.tagline)}</li>`).join("")}</ul>`,
    `<ul>${socials.map((s) => `<li><a href="${escapeHtml(s.url)}" rel="me">${e(s.label)}</a></li>`).join("")}</ul></main>`,
  ].join("");
}

/** Serialises JSON for an inline <script>, so "</script>" inside content cannot break out of it. */
const inlineJson = (value: unknown) => JSON.stringify(value).replace(/</g, "\u003c");

/**
 * Streams the SPA shell with the portfolio embedded (no API round trip on first paint)
 * and page-specific meta tags for search engines and link previews.
 */
export function renderDocument(
  shell: Response,
  portfolio: Portfolio,
  meta: PageMeta,
  site: string,
  status = 200,
  project: Project | null = null,
): Response {
  const setContent = (content: string) => ({
    element(el: Element) {
      el.setAttribute("content", content);
    },
  });

  const head = [
    meta.image ? `<meta property="og:image:alt" content="${escapeHtml(meta.imageAlt)}">` : "",
    meta.image ? `<meta name="twitter:image:alt" content="${escapeHtml(meta.imageAlt)}">` : "",
    `<script type="application/ld+json">${inlineJson(personSchema(portfolio, site))}</script>`,
    project ? `<script type="application/ld+json">${inlineJson(projectSchema(portfolio, project, site))}</script>` : "",
  ].join("");

  const rewritten = new HTMLRewriter()
    .on("title", {
      element(el) {
        el.setInnerContent(meta.title);
      },
    })
    .on('meta[name="description"]', setContent(meta.description))
    .on('meta[property="og:title"]', setContent(meta.title))
    .on('meta[property="og:description"]', setContent(meta.description))
    .on('meta[property="og:url"]', setContent(meta.url))
    .on('meta[name="twitter:title"]', setContent(meta.title))
    .on('meta[name="twitter:description"]', setContent(meta.description))
    .on('link[rel="canonical"]', {
      element(el) {
        el.setAttribute("href", meta.url);
      },
    })
    .on('meta[property="og:image"], meta[name="twitter:image"]', {
      element(el) {
        if (meta.image) el.setAttribute("content", meta.image);
      },
    })
    .on("head", {
      element(el) {
        el.append(head, { html: true });
      },
    })
    .on("#root", {
      element(el) {
        el.setInnerContent(fallbackContent(portfolio, project), { html: true });
      },
    })
    .on("body", {
      element(el) {
        el.append(`<script id="portfolio-data" type="application/json">${inlineJson(portfolio)}</script>`, {
          html: true,
        });
      },
    })
    .transform(shell);

  const headers = new Headers(rewritten.headers);
  headers.delete("ETag");
  headers.delete("Content-Length");
  headers.set("Content-Type", "text/html; charset=utf-8");
  headers.set("Cache-Control", "public, max-age=0, must-revalidate");
  return new Response(rewritten.body, { status, headers });
}
