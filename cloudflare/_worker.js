export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const subdomainYear = url.hostname.match(/^(2026|2027)\./)?.[1];
    const isPagesPreview = url.hostname.endsWith(".pages.dev");
    const year = subdomainYear ?? (isPagesPreview ? "2027" : null);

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
