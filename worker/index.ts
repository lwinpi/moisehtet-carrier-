/** Cloudflare Worker entry point for OrbitLine. */
import {
  handleImageOptimization,
  DEFAULT_DEVICE_SIZES,
  DEFAULT_IMAGE_SIZES,
} from "vinext/server/image-optimization";
import handler from "vinext/server/app-router-entry";

interface Fetcher {
  fetch(request: Request): Response | Promise<Response>;
}

interface RateLimiter {
  limit(options: { key: string }): Promise<{ success: boolean }>;
}

interface Env {
  ASSETS: Fetcher;
  IMAGES: {
    input(stream: ReadableStream): {
      transform(options: Record<string, unknown>): {
        output(options: {
          format: string;
          quality: number;
        }): Promise<{ response(): Response }>;
      };
    };
  };
  RATE_LIMITER: RateLimiter;
}

interface ExecutionContext {
  waitUntil(promise: Promise<unknown>): void;
  passThroughOnException(): void;
}

const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  "base-uri 'self'",
  "object-src 'none'",
  "frame-ancestors 'none'",
  "form-action 'self'",
  "script-src 'self' 'unsafe-inline'",
  "script-src-attr 'none'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "connect-src 'self' https://telnyx.com https://*.telnyx.com wss://telnyx.com wss://*.telnyx.com",
  "media-src 'self' data: blob:",
  "worker-src 'self' blob:",
  "manifest-src 'self'",
].join("; ");

const ALLOWED_METHODS = new Set(["GET", "HEAD"]);

function isLocalHostname(hostname: string): boolean {
  return hostname === "localhost" || hostname === "127.0.0.1" || hostname === "[::1]";
}

function withSecurityHeaders(response: Response, url: URL): Response {
  const headers = new Headers(response.headers);
  headers.set("content-security-policy", CONTENT_SECURITY_POLICY);
  headers.set("cross-origin-opener-policy", "same-origin");
  headers.set("origin-agent-cluster", "?1");
  headers.set(
    "permissions-policy",
    "camera=(), microphone=(self), geolocation=(), payment=(), usb=(), browsing-topics=()",
  );
  headers.set("referrer-policy", "no-referrer");
  headers.set("x-content-type-options", "nosniff");
  headers.set("x-frame-options", "DENY");
  headers.set("x-xss-protection", "0");

  if (url.protocol === "https:") {
    headers.set("strict-transport-security", "max-age=31536000");
  }

  if (
    response.status >= 400 ||
    headers.get("content-type")?.toLowerCase().startsWith("text/html")
  ) {
    headers.set("cache-control", "no-store");
  }

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

const worker = {
  async fetch(
    request: Request,
    env: Env,
    ctx: ExecutionContext,
  ): Promise<Response> {
    const url = new URL(request.url);

    if (url.protocol === "http:" && !isLocalHostname(url.hostname)) {
      url.protocol = "https:";
      return withSecurityHeaders(Response.redirect(url, 308), url);
    }

    if (!ALLOWED_METHODS.has(request.method)) {
      return withSecurityHeaders(
        new Response("Method not allowed.", {
          status: 405,
          headers: { allow: "GET, HEAD" },
        }),
        url,
      );
    }

    const { success } = await env.RATE_LIMITER.limit({
      key: request.headers.get("cf-connecting-ip") ?? "unknown",
    });
    if (!success) {
      return withSecurityHeaders(
        new Response("Too many requests.", {
          status: 429,
          headers: { "retry-after": "60" },
        }),
        url,
      );
    }

    if (url.pathname === "/_vinext/image") {
      const allowedWidths = [...DEFAULT_DEVICE_SIZES, ...DEFAULT_IMAGE_SIZES];
      return withSecurityHeaders(
        await handleImageOptimization(
          request,
          {
            fetchAsset: async (path) =>
              env.ASSETS.fetch(new Request(new URL(path, request.url))),
            transformImage: async (body, { width, format, quality }) => {
              const result = await env.IMAGES.input(body)
                .transform(width > 0 ? { width } : {})
                .output({ format, quality });
              return result.response();
            },
          },
          allowedWidths,
        ),
        url,
      );
    }
    return withSecurityHeaders(await handler.fetch(request, env, ctx), url);
  },
};

export default worker;
