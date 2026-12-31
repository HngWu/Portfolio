import { CommandPalette } from "@/components/cli/CommandPalette";
import { UnifiedTransitionOverlay } from "@/components/layout/UnifiedTransitionOverlay";
import { ModeTransitionOverlay } from "@/components/layout/ModeTransitionOverlay";
import { InitialLoaderOverlay } from "@/components/layout/InitialLoaderOverlay";
import { ArcaneBackground } from "@/components/background/ArcaneBackground";
import { PerformanceMonitor } from "@/components/performance/PerformanceMonitor";
import { PageTransitionsProvider } from "@/components/providers/PageTransitionsProvider";
import { Navbar } from "@/components/nav/Navbar";
import { getPageTransitions } from "@/app/actions/page-transitions";
import { getThemeDefaults } from "@/app/actions/theme-settings";
import { getPortfolioContent, getSearchableContent } from "@/lib/content/portfolio";

export default async function PublicLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [content, transitionRules, themeDefaults] = await Promise.all([
    getPortfolioContent(),
    getPageTransitions(),
    getThemeDefaults().catch(() => ({
      quick: "legacy" as const,
      deep: "legacy" as const,
    })),
  ]);
  const searchableContent = getSearchableContent(content);

  return (
    <>
      <InitialLoaderOverlay initialDefaults={themeDefaults} />
      <PerformanceMonitor />
      <ArcaneBackground />
      <ModeTransitionOverlay />
      <UnifiedTransitionOverlay />
      <CommandPalette initialContent={searchableContent} />
      <Navbar />
      <PageTransitionsProvider initialRules={transitionRules}>
        {children}
      </PageTransitionsProvider>
    </>
  );
}
