const SITE_NAME = "TeeTime Scotland";
const SITE_URL = "https://teetimescotland.co.uk";

const DEFAULT_SEO = {
  title: "TeeTime Scotland | Find Your Next Fairway",
  description:
    "Explore Scotland’s golf courses, find open competitions and track your golfing journey, all in one place.",
  path: "/",
  image: "/images/panmure.jpg",
};

function setMetaTag(attribute, name, content) {
  let element = document.head.querySelector(`meta[${attribute}="${name}"]`);

  if (!element) {
    element = document.createElement("meta");
    element.setAttribute(attribute, name);
    document.head.appendChild(element);
  }

  element.setAttribute("content", content);
}

function setCanonicalUrl(url) {
  let element = document.head.querySelector('link[rel="canonical"]');

  if (!element) {
    element = document.createElement("link");
    element.setAttribute("rel", "canonical");
    document.head.appendChild(element);
  }

  element.setAttribute("href", url);
}

export function setSEO(options = {}) {
  const { title, description, path, image } = {
    ...DEFAULT_SEO,
    ...options,
  };

  const url = new URL(path, SITE_URL).href;
  const imageUrl = new URL(image, SITE_URL).href;

  document.title = title;

  setMetaTag("name", "description", description);

  setCanonicalUrl(url);

  // Open Graph
  setMetaTag("property", "og:title", title);
  setMetaTag("property", "og:description", description);
  setMetaTag("property", "og:url", url);
  setMetaTag("property", "og:image", imageUrl);
  setMetaTag("property", "og:site_name", SITE_NAME);
  setMetaTag("property", "og:type", "website");

  // Twitter / X
  setMetaTag("name", "twitter:card", "summary_large_image");
  setMetaTag("name", "twitter:title", title);
  setMetaTag("name", "twitter:description", description);
  setMetaTag("name", "twitter:image", imageUrl);
}

export function resetSEO() {
  setSEO();
}
