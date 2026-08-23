import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const description =
  "OrbitLine is a private browser calling prototype with optional Telnyx SIP voice and clearly labeled demo messaging and voicemail.";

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
    title: "OrbitLine — Private Internet calling prototype",
    description,
    openGraph: {
      type: "website",
      title: "OrbitLine — Private Internet calling prototype",
      description,
      siteName: "OrbitLine",
      images: [
        {
          url: new URL("/og.png", origin).toString(),
          width: 1200,
          height: 630,
          alt: "OrbitLine — Your cloud phone, designed for the edge.",
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: "OrbitLine — Private Internet calling prototype",
      description,
      images: [new URL("/og.png", origin).toString()],
    },
  };
}

export const viewport: Viewport = {
  themeColor: "#07101e",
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
      <body className={`${geistSans.variable} ${geistMono.variable}`}>
        {children}
      </body>
    </html>
  );
}
