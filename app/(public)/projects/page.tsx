import { DetailShell } from "@/components/detail/DetailShell"
import { getInitialProjectItems, enrichProjectsWithLiveGitHub } from "@/lib/projects/data"
import { Infinite3DCarousel } from "@/components/projects/Infinite3DCarousel"
import { sanitizeHref } from "@/lib/utils/safe-url"

export const revalidate = 3600

export const metadata = {
  title: "Projects Showcase",
  description:
    "Explore an infinite 3D carousel of open-source projects, real-time architectures, and full-stack systems built by HngWu.",
}

export default async function ProjectsPage() {
  const initialProjects = getInitialProjectItems()
  const projects = await enrichProjectsWithLiveGitHub(initialProjects)

  return (
    <DetailShell
      typeLabel="WORK"
      title="Projects Showcase"
      descriptor="An interactive 3D spatial ring of GitHub repositories, real-time architectures, and high-performance systems."
      hideHero
      maxWidth="max-w-[1400px]"
    >
      {/* 
        Semantic HTML crawlability & no-JS fallback list:
        Crawlers and non-JS clients read this clean semantic list while modern browsers
        render the interactive 3D carousel.
      */}
      <noscript>
        <section className="my-8 space-y-4">
          <h2 className="text-xl font-bold text-white">All Projects</h2>
          <ul className="space-y-4">
            {projects.map((p) => (
              <li key={p.id} className="p-4 rounded-xl border border-white/10 bg-white/5">
                <h3 className="text-lg font-semibold text-white">{p.name}</h3>
                <p className="text-sm text-white/70">{p.description}</p>
                <div className="mt-2 flex gap-4 text-xs font-mono text-white/50">
                  <span>Language: {p.language}</span>
                  <span>Status: {p.status}</span>
                  {sanitizeHref(p.githubUrl) && <a href={sanitizeHref(p.githubUrl)} target="_blank" rel="noopener noreferrer" className="underline">Repository</a>}
                  {sanitizeHref(p.liveUrl) && <a href={sanitizeHref(p.liveUrl)} target="_blank" rel="noopener noreferrer" className="underline">Live Demo</a>}
                </div>
              </li>
            ))}
          </ul>
        </section>
      </noscript>

      <section aria-label="All projects directory" className="sr-only">
        <h2>All Projects</h2>
        <ul>
          {projects.map((p) => {
            const safeGithub = sanitizeHref(p.githubUrl)
            const safeLive = sanitizeHref(p.liveUrl)
            return (
              <li key={`sr-${p.id}`}>
                <a href={`/projects/${p.slug}`}>{p.name}</a> — {p.description}
                {safeGithub && <a href={safeGithub} target="_blank" rel="noopener noreferrer">Repository</a>}
                {safeLive && <a href={safeLive} target="_blank" rel="noopener noreferrer">Live Demo</a>}
              </li>
            )
          })}
        </ul>
      </section>

      {/* Interactive 3D GitHub Carousel */}
      <Infinite3DCarousel initialProjects={projects} />
    </DetailShell>
  )
}
