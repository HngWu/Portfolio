import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, IBM_Plex_Sans_Condensed } from "next/font/google";
import { Playfair_Display } from "next/font/google";
import { ThemeApplier } from "@/components/providers/ThemeApplier";
import { ModeApplier } from "@/components/providers/ModeApplier";
import { DynamicFavicon } from "@/components/ui/DynamicFavicon";
import { buildPreHydrationThemeScript } from "@/lib/theme-palette";
import { getThemeDefaults } from "@/app/actions/theme-settings";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-ui",
  subsets: ["latin"],
  display: "swap",
  preload: true,
});

const geistMono = Geist_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
  display: "swap",
  preload: true,
});

const deepDiveFont = IBM_Plex_Sans_Condensed({
  weight: ["400", "500", "600", "700"],
  variable: "--font-deep-dive",
  subsets: ["latin"],
  display: "swap",
  preload: false,
});

const playfair = Playfair_Display({
  variable: "--font-display",
  subsets: ["latin"],
  display: "swap",
  preload: false,
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#050505",
  colorScheme: "dark",
};

const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "http://localhost:3000");

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Tan Hng Wu | Software Engineer",
    template: "%s | Tan Hng Wu",
  },
  description:
    "Full-stack software engineer portfolio featuring enterprise systems, real-time web applications, interactive 3D visuals, and technical case studies.",
  openGraph: {
    type: "website",
    locale: "en_SG",
    siteName: "Tan Hng Wu",
    title: "Tan Hng Wu | Software Engineer",
    description:
      "Full-stack software engineer portfolio featuring enterprise systems, real-time web applications, interactive 3D visuals, and technical case studies.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Tan Hng Wu | Software Engineer",
    description:
      "Full-stack software engineer portfolio featuring enterprise systems, real-time web applications, and interactive 3D visuals.",
  },
  icons: {
    icon: [
      { url: "/icon.svg", type: "image/svg+xml" },
    ],
    apple: "/icon.svg",
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const themeDefaults = await getThemeDefaults().catch(() => ({
    quick: "legacy" as const,
    deep: "legacy" as const,
  }));
  const preHydrationScript = buildPreHydrationThemeScript(themeDefaults);

  return (
    <html lang="en" className="dark overflow-x-hidden" suppressHydrationWarning>
      <head>
        <link
          rel="preload"
          href="/fonts/NotoSansRunic-Regular.ttf"
          as="font"
          type="font/ttf"
          crossOrigin="anonymous"
        />
        <script dangerouslySetInnerHTML={{ __html: preHydrationScript }} />
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} ${deepDiveFont.variable} ${playfair.variable} antialiased overflow-x-hidden w-full max-w-full min-h-screen relative`}
      >
        <ThemeApplier initialDefaults={themeDefaults} />
        <ModeApplier />
        <DynamicFavicon />
        {children}
      </body>
    </html>
  );
}
