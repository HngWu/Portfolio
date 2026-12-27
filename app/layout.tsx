import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, IBM_Plex_Sans_Condensed } from "next/font/google";
import { Playfair_Display } from "next/font/google";
import { CommandPalette } from "@/components/cli/CommandPalette";
import { UnifiedTransitionOverlay } from "@/components/layout/UnifiedTransitionOverlay";
import { ModeTransitionOverlay } from "@/components/layout/ModeTransitionOverlay";
import { InitialLoaderOverlay } from "@/components/layout/InitialLoaderOverlay";
import { ArcaneBackground } from "@/components/background/ArcaneBackground";
import { ThemeApplier } from "@/components/providers/ThemeApplier";
import { ModeApplier } from "@/components/providers/ModeApplier";
import { DynamicFavicon } from "@/components/ui/DynamicFavicon";
import { PerformanceMonitor } from "@/components/performance/PerformanceMonitor";
import { PageTransitionsProvider } from "@/components/providers/PageTransitionsProvider";
import { buildPreHydrationThemeScript } from "@/lib/theme-palette";
import { getPageTransitions } from "@/app/actions/page-transitions";
import { getThemeDefaults } from "@/app/actions/theme-settings";
import { getPortfolioContent, getSearchableContent } from "@/lib/content/portfolio";
import { Navbar } from "@/components/nav/Navbar";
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

export const metadata: Metadata = {
  title: {
    default: "Portfolio",
    template: "%s | Portfolio",
  },
  description: "Creative Developer & Software Engineer Portfolio",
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
  const content = await getPortfolioContent();
  const searchableContent = getSearchableContent(content);
  const transitionRules = await getPageTransitions();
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
        <InitialLoaderOverlay initialDefaults={themeDefaults} />
        <ThemeApplier initialDefaults={themeDefaults} />
        <ModeApplier />
        <DynamicFavicon />
        <PerformanceMonitor />
        <ArcaneBackground />
        <ModeTransitionOverlay />
        <UnifiedTransitionOverlay />
        <CommandPalette initialContent={searchableContent} />
        <Navbar />
        <PageTransitionsProvider initialRules={transitionRules}>
          {children}
        </PageTransitionsProvider>
      </body>
    </html>
  );
}
