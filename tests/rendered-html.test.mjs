import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import vm from "node:vm";

function tags(html, tagName) {
  return html.match(new RegExp(`<${tagName}\\b[^>]*>`, "gi")) ?? [];
}

function attribute(tag, name) {
  const match = tag.match(new RegExp(`\\b${name}=(['"])(.*?)\\1`, "i"));
  return match?.[2] ?? null;
}

function findTag(html, tagName, attributeName, expectedValue) {
  return tags(html, tagName).find(
    (tag) => attribute(tag, attributeName)?.toLowerCase() === expectedValue,
  );
}

function pngDimensions(buffer) {
  assert.equal(buffer.subarray(1, 4).toString("ascii"), "PNG");
  return [buffer.readUInt32BE(16), buffer.readUInt32BE(20)];
}

async function render(
  envOverrides = {},
  { url = "http://localhost/", init = {} } = {},
) {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}`);
  const { default: worker } = await import(workerUrl.href);
  const headers = new Headers(init.headers);
  if (!headers.has("accept")) headers.set("accept", "text/html");

  return worker.fetch(
    new Request(url, { ...init, headers }),
    {
      ASSETS: { fetch: async () => new Response("Not found", { status: 404 }) },
      RATE_LIMITER: { limit: async () => ({ success: true }) },
      ...envOverrides,
    },
    {
      waitUntil() {},
      passThroughOnException() {},
    },
  );
}

test("server-renders the OrbitLine rainbow landing page", async () => {
  const response = await render();
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^text\/html\b/i);
  assert.equal(response.headers.get("x-content-type-options"), "nosniff");
  assert.equal(response.headers.get("x-frame-options"), "DENY");
  assert.equal(response.headers.get("referrer-policy"), "no-referrer");
  assert.equal(response.headers.get("cross-origin-opener-policy"), "same-origin");
  assert.match(response.headers.get("content-security-policy") ?? "", /frame-ancestors 'none'/);
  assert.equal(response.headers.get("cache-control"), "no-store");

  const html = await response.text();
  assert.match(html, /<title[^>]*>OrbitLine — Your number, untethered<\/title>/i);
  assert.match(html, />\s*OrbitLine\s*</i);
  assert.match(html, /Your number,/i);
  assert.match(html, /It’s not another phone app/i);
  assert.match(html, /orbitline status/i);
  assert.match(html, /CONCEPT PRICING/i);
  assert.match(html, /composite persona/i);
  assert.equal((html.match(/<article class="feature-card\b/gi) ?? []).length, 3);
  assert.equal((html.match(/<article class="price-card\b/gi) ?? []).length, 3);
  assert.doesNotMatch(html, /Connect Telnyx|Telnyx login token/i);
  assert.doesNotMatch(html, />\s*(Terms|Privacy policy)\s*</i);
  assert.doesNotMatch(html, /codex-preview|react-loading-skeleton/i);
});

test("rejects requests once the rate limiter trips", async () => {
  const response = await render({
    RATE_LIMITER: { limit: async () => ({ success: false }) },
  });
  assert.equal(response.status, 429);
  assert.equal(response.headers.get("retry-after"), "60");
  assert.equal(response.headers.get("x-content-type-options"), "nosniff");
  assert.equal(response.headers.get("cache-control"), "no-store");
});

test("forces HTTPS and rejects mutation methods", async () => {
  const redirect = await render({}, { url: "http://orbitline.example/" });
  assert.equal(redirect.status, 308);
  assert.equal(redirect.headers.get("location"), "https://orbitline.example/");
  assert.equal(
    redirect.headers.get("strict-transport-security"),
    "max-age=31536000",
  );

  const rejected = await render(
    { RATE_LIMITER: { limit: async () => assert.fail("POST must be rejected before rate limiting") } },
    { init: { method: "POST", body: "{}" } },
  );
  assert.equal(rejected.status, 405);
  assert.equal(rejected.headers.get("allow"), "GET, HEAD");
  assert.equal(rejected.headers.get("x-frame-options"), "DENY");
});

test("publishes OrbitLine metadata and install links", async () => {
  const response = await render();
  const html = await response.text();

  const description = findTag(html, "meta", "name", "description");
  assert.ok(description, "expected a description meta tag");
  assert.equal(
    attribute(description, "content"),
    "OrbitLine is a private cloud phone concept that keeps one number moving across permitted internet paths — including satellite Wi-Fi.",
  );

  const theme = findTag(html, "meta", "name", "theme-color");
  assert.ok(theme, "expected a theme-color meta tag");
  assert.equal(attribute(theme, "content")?.toLowerCase(), "#ffffff");

  const manifest = findTag(html, "link", "rel", "manifest");
  assert.ok(manifest, "expected a web app manifest link");
  assert.equal(attribute(manifest, "href"), "/manifest.webmanifest");
});

test("keeps the secure telephony boundary out of the marketing surface", async () => {
  const [source, app, page, packageSource] = await Promise.all([
    readFile(new URL("../app/telephony.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/OrbitLineApp.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../package.json", import.meta.url), "utf8"),
  ]);
  const packageJson = JSON.parse(packageSource);

  assert.match(source, /interface TelephonyAdapter/);
  assert.match(source, /getConnectivity\(\)/);
  assert.match(source, /dial\(number: E164/);
  assert.match(source, /sendMessage\(/);
  assert.match(source, /markVoicemailRead\(/);
  assert.match(source, /TelnyxRTC/);
  assert.match(source, /login_token: loginToken/);
  assert.doesNotMatch(source, /username:|password:/);
  assert.match(source, /remoteElement: "orbitline-remote-audio"/);
  assert.match(source, /setMuted\(callId: string, muted: boolean\)/);
  assert.match(source, /emergencyCalling: false/);
  assert.doesNotMatch(app, /localStorage|sessionStorage|dangerouslySetInnerHTML/);
  assert.match(app, /MAX_MESSAGE_LENGTH = 1_000/);
  assert.match(app, /MAX_LOGIN_TOKEN_LENGTH = 4_096/);
  assert.doesNotMatch(page, /OrbitLineApp|connectTelnyx|new TelnyxRTC/);
  assert.match(page, /lucide-react/);
  assert.match(page, /const tiers = \[/);
  assert.match(page, /illustrative/i);
  assert.equal(packageJson.name, "orbitline");
  assert.match(packageJson.dependencies?.["@telnyx/webrtc"] ?? "", /^2\.27\./);
  assert.equal(packageJson.dependencies?.["lucide-react"], "^0.468.0");
});

test("keeps the installable cache on the static side of the telecom boundary", async () => {
  const [manifestSource, serviceWorker, staticHeaders, socialCard] = await Promise.all([
    readFile(new URL("../public/manifest.webmanifest", import.meta.url), "utf8"),
    readFile(new URL("../public/sw.js", import.meta.url), "utf8"),
    readFile(new URL("../public/_headers", import.meta.url), "utf8"),
    readFile(new URL("../public/og-rainbow.png", import.meta.url)),
  ]);
  const manifest = JSON.parse(manifestSource);

  assert.match(staticHeaders, /Strict-Transport-Security: max-age=31536000/);
  assert.match(staticHeaders, /X-Content-Type-Options: nosniff/);
  assert.match(staticHeaders, /Permissions-Policy:/);
  assert.equal(socialCard.subarray(1, 4).toString("ascii"), "PNG");

  assert.equal(manifest.name, "OrbitLine");
  assert.equal(manifest.start_url, "/");
  assert.equal(manifest.scope, "/");
  assert.equal(manifest.display, "standalone");
  assert.equal(manifest.orientation, "portrait-primary");
  assert.equal(manifest.background_color.toLowerCase(), "#ffffff");
  assert.equal(manifest.theme_color.toLowerCase(), "#6c21ff");
  assert.deepEqual(
    manifest.icons.map(({ src, sizes }) => [src, sizes]),
    [
      ["/icon-192.png", "192x192"],
      ["/icon-512.png", "512x512"],
    ],
  );

  const [favicon, icon192, icon512] = await Promise.all([
    readFile(new URL("../public/favicon.png", import.meta.url)),
    readFile(new URL("../public/icon-192.png", import.meta.url)),
    readFile(new URL("../public/icon-512.png", import.meta.url)),
  ]);
  assert.deepEqual(pngDimensions(favicon), [64, 64]);
  assert.deepEqual(pngDimensions(icon192), [192, 192]);
  assert.deepEqual(pngDimensions(icon512), [512, 512]);

  const listeners = new Map();
  const cache = {
    match: async () => new Response("cached"),
    put: async () => undefined,
  };
  vm.runInNewContext(serviceWorker, {
    URL,
    caches: {
      keys: async () => [],
      open: async () => cache,
      delete: async () => true,
    },
    fetch: async () => new Response("network"),
    self: {
      location: { origin: "http://localhost" },
      clients: { claim: async () => undefined },
      skipWaiting: async () => undefined,
      addEventListener(type, listener) {
        listeners.set(type, listener);
      },
    },
  });

  const fetchListener = listeners.get("fetch");
  assert.equal(typeof fetchListener, "function");

  function interceptionFor(request) {
    let response;
    fetchListener({
      request,
      respondWith(value) {
        response = value;
      },
    });
    return response;
  }

  assert.equal(
    interceptionFor(new Request("http://localhost/api/calls")),
    undefined,
    "telecom API reads must stay on the network",
  );
  assert.equal(
    interceptionFor(
      new Request("http://localhost/api/messages", {
        method: "POST",
        body: "{}",
      }),
    ),
    undefined,
    "telecom API writes must stay on the network",
  );
  assert.equal(
    interceptionFor({
      method: "GET",
      mode: "navigate",
      url: "http://localhost/",
      headers: new Headers(),
    }),
    undefined,
    "HTML navigations must stay on the network",
  );

  const staticResponse = interceptionFor(
    new Request("http://localhost/_next/static/chunks/app.js"),
  );
  assert.equal(typeof staticResponse?.then, "function");
  assert.equal(await (await staticResponse).text(), "cached");
});
