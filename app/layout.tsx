import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import { Geist, Geist_Mono, Inter, Space_Grotesk } from "next/font/google";
import "./marketing.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const spaceGrotesk = Space_Grotesk({
  variable: "--font-space-grotesk",
  subsets: ["latin"],
});

const description =
  "OrbitLine is a private cloud phone concept that keeps one number moving across permitted internet paths — including satellite Wi-Fi.";

function firstHeaderValue(value: string | null) {
  return value?.split(",")[0]?.trim() || "";
}

export async function generateMetadata(): Promise<Metadata> {
  const incomingHeaders = await headers();
  const forwardedHost = firstHeaderValue(incomingHeaders.get("x-forwarded-host"));
  const host = forwardedHost || firstHeaderValue(incomingHeaders.get("host"));
  const forwardedProtocol = firstHeaderValue(
    incomingHeaders.get("x-forwarded-proto"),
  );
  const protocol = forwardedProtocol === "http" ? "http" : "https";

  let origin = "http://localhost:3000";
  if (host && /^[a-z0-9.:[\]-]+$/i.test(host)) {
    origin = `${protocol}://${host}`;
  }

  return {
    metadataBase: new URL(origin),
    title: "OrbitLine — Your number, untethered",
    description,
    openGraph: {
      type: "website",
      title: "OrbitLine — Your number, untethered",
      description,
      siteName: "OrbitLine",
      images: [
        {
          url: new URL("/og-rainbow.png", origin).toString(),
          width: 1200,
          height: 630,
          alt: "OrbitLine — It’s not another phone app; it’s your number, untethered.",
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: "OrbitLine — Your number, untethered",
      description,
      images: [new URL("/og-rainbow.png", origin).toString()],
    },
  };
}

export const viewport: Viewport = {
  themeColor: "#ffffff",
  colorScheme: "light",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="manifest" href="/manifest.webmanifest" />
        <link rel="icon" href="/favicon.png" />
        <link rel="apple-touch-icon" href="/icon-192.png" />
      </head>
      <body className={`${geistSans.variable} ${geistMono.variable} ${inter.variable} ${spaceGrotesk.variable}`}>
        {children}
      </body>
    </html>
  );
}
