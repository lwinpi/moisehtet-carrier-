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

async function render(envOverrides = {}) {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}`);
  const { default: worker } = await import(workerUrl.href);

  return worker.fetch(
    new Request("http://localhost/", { headers: { accept: "text/html" } }),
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

test("server-renders the OrbitLine communications shell", async () => {
  const response = await render();
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^text\/html\b/i);

  const html = await response.text();
  assert.match(
    html,
    /<title[^>]*>OrbitLine — Private Internet calling prototype<\/title>/i,
  );
  assert.match(html, /data-app-shell=["']orbitline["']/i);
  assert.match(html, />\s*OrbitLine\s*</i);
  assert.match(html, />\s*Your cloud phone, designed for the edge\.\s*</i);
  assert.match(html, />\s*Calls\s*</i);
  assert.match(html, />\s*Messages\s*</i);
  assert.match(html, />\s*Voicemail\s*</i);
  assert.match(html, /Provider sandbox/i);
  assert.match(html, /Emergency calling/i);
  assert.doesNotMatch(html, /data-app-shell=["']pager-relay["']/i);
  assert.doesNotMatch(html, /codex-preview|react-loading-skeleton/i);
});

test("rejects requests once the rate limiter trips", async () => {
  const response = await render({
    RATE_LIMITER: { limit: async () => ({ success: false }) },
  });
  assert.equal(response.status, 429);
  assert.equal(response.headers.get("retry-after"), "60");
});

test("publishes OrbitLine metadata and install links", async () => {
  const response = await render();
  const html = await response.text();

  const description = findTag(html, "meta", "name", "description");
  assert.ok(description, "expected a description meta tag");
  assert.equal(
    attribute(description, "content"),
    "OrbitLine is a private browser calling prototype with optional Telnyx SIP voice and clearly labeled demo messaging and voicemail.",
  );

  const theme = findTag(html, "meta", "name", "theme-color");
  assert.ok(theme, "expected a theme-color meta tag");
  assert.equal(attribute(theme, "content")?.toLowerCase(), "#07101e");

  const manifest = findTag(html, "link", "rel", "manifest");
  assert.ok(manifest, "expected a web app manifest link");
  assert.equal(attribute(manifest, "href"), "/manifest.webmanifest");
});

test("defines a provider-neutral telephony boundary", async () => {
  const [source, page, packageSource] = await Promise.all([
    readFile(new URL("../app/telephony.ts", import.meta.url), "utf8"),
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
  assert.match(source, /remoteElement: "orbitline-remote-audio"/);
  assert.match(source, /setMuted\(callId: string, muted: boolean\)/);
  assert.match(source, /emergencyCalling: false/);
  assert.match(page, /OrbitLineApp/);
  assert.equal(packageJson.name, "orbitline");
  assert.equal(packageJson.dependencies?.["@telnyx/webrtc"], "2.27.8");
  assert.equal(packageJson.dependencies?.["lucide-react"], "^0.468.0");
});

test("keeps the installable cache on the static side of the telecom boundary", async () => {
  const [manifestSource, serviceWorker] = await Promise.all([
    readFile(new URL("../public/manifest.webmanifest", import.meta.url), "utf8"),
    readFile(new URL("../public/sw.js", import.meta.url), "utf8"),
  ]);
  const manifest = JSON.parse(manifestSource);

  assert.equal(manifest.name, "OrbitLine");
  assert.equal(manifest.start_url, "/");
  assert.equal(manifest.scope, "/");
  assert.equal(manifest.display, "standalone");
  assert.equal(manifest.orientation, "portrait-primary");
  assert.equal(manifest.theme_color.toLowerCase(), "#07101e");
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
