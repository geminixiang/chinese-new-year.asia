const CURRENT_YEAR = "2027";
const ROOT_DOMAIN = "chinese-new-year.asia";

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const subdomainYear = url.hostname.match(/^(2026|2027)\./)?.[1];
    const isRootDomain = url.hostname === ROOT_DOMAIN;
    const isPagesPreview = url.hostname.endsWith(".pages.dev");

    if (isRootDomain && ["/robots.txt", "/sitemap.xml"].includes(url.pathname)) {
      return env.ASSETS.fetch(new Request(new URL(url.pathname, url), request));
    }

    const year = subdomainYear ?? (isRootDomain || isPagesPreview ? CURRENT_YEAR : null);

    if (!year) {
      return new Response("Unknown Chinese New Year site", {
        status: 404,
        headers: { "content-type": "text/plain; charset=utf-8" }
      });
    }

    url.pathname = url.pathname === "/"
      ? `/${year}/`
      : `/${year}${url.pathname}`;

    return env.ASSETS.fetch(new Request(url, request));
  }
};
