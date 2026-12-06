export interface PageMetadataInput {
  title: string;
  description: string;
  canonicalPath?: string;
  jsonLdId?: string;
  jsonLd?: Record<string, unknown> | null;
}

function setMetaContent(selector: string, value: string) {
  if (typeof document === "undefined") return;
  const el = document.querySelector(selector);
  if (el) {
    el.setAttribute("content", value);
  }
}

export function updatePageMetadata({
  title,
  description,
  canonicalPath,
  jsonLdId,
  jsonLd,
}: PageMetadataInput) {
  if (typeof document === "undefined") return;

  document.title = title;
  setMetaContent('meta[name="description"]', description);
  setMetaContent('meta[property="og:title"]', title);
  setMetaContent('meta[property="og:description"]', description);
  setMetaContent('meta[name="twitter:title"]', title);
  setMetaContent('meta[name="twitter:description"]', description);

  if (typeof window !== "undefined") {
    const resolvedUrl = canonicalPath
      ? `${window.location.origin}${canonicalPath}`
      : `${window.location.origin}${window.location.pathname}`;
    setMetaContent('meta[property="og:url"]', resolvedUrl);
    const canonical = document.querySelector('link[rel="canonical"]');
    if (canonical) {
      canonical.setAttribute("href", resolvedUrl);
    }
    const ogImg = document.querySelector('meta[property="og:image"]');
    const twImg = document.querySelector('meta[name="twitter:image"]');
    const imageAbs = `${window.location.origin}${import.meta.env.BASE_URL}og-cover.jpg`;
    if (ogImg) ogImg.setAttribute("content", imageAbs);
    if (twImg) twImg.setAttribute("content", imageAbs);
  }

  if (jsonLdId) {
    const existing = document.getElementById(jsonLdId);
    if (jsonLd) {
      const script =
        (existing as HTMLScriptElement | null) ??
        document.createElement("script");
      script.id = jsonLdId;
      script.type = "application/ld+json";
      script.textContent = JSON.stringify(jsonLd);
      if (!existing) {
        document.head.appendChild(script);
      }
    } else if (existing) {
      existing.remove();
    }
  }
}
