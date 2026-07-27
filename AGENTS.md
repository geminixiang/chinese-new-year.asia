OpenSEO skills live project-locally under `.pi/skills/`.
Update with `tmp=$(mktemp -d) && git clone --depth 1 https://github.com/every-app/open-seo.git "$tmp/open-seo" && rm -rf .pi/skills && mkdir -p .pi/skills && cp -R "$tmp/open-seo/.agents/skills/." .pi/skills/ && rm -rf "$tmp"`.
