import { useEffect, useMemo, useState } from "react";
import { About } from "./components/About";
import { CaseStudy } from "./components/CaseStudy";
import { Contact } from "./components/Contact";
import { Education } from "./components/Education";
import { Footer } from "./components/Footer";
import { Hero } from "./components/Hero";
import { Impact } from "./components/Impact";
import { LocalNav } from "./components/LocalNav";
import { MenuButton, MobileMenu } from "./components/MobileMenu";
import { Ownership } from "./components/Ownership";
import { Journey } from "./components/Journey";
import { Moments } from "./components/Moments";
import { Quote } from "./components/Quote";
import { Research } from "./components/Research";
import { Tools } from "./components/Tools";
import { Work } from "./components/Work";
import { localize } from "../shared/localize";
import { usePreferences } from "./lib/prefs";
import { useCaseRoute } from "./lib/useCaseRoute";
import { useInPageLinks } from "./lib/useInPageLinks";
import { usePortfolio } from "./lib/usePortfolio";

export default function App() {
  const source = usePortfolio();
  const { lang } = usePreferences();
  const portfolio = useMemo(() => (source ? localize(source, lang) : null), [source, lang]);
  const route = useCaseRoute();
  const [menuOpen, setMenuOpen] = useState(false);

  const project = portfolio?.projects.find((p) => p.slug === route.slug) ?? null;
  const caseOpen = project !== null;

  useInPageLinks(portfolio !== null);

  // Lift the intro curtain (index.html) once content is in, after the wordmark (~3.6s) has played.
  useEffect(() => {
    if (!portfolio) return;
    const t = setTimeout(() => document.getElementById("preloader")?.classList.add("done"), Math.max(0, 3600 - performance.now()));
    return () => clearTimeout(t);
  }, [portfolio !== null]);

  // Unknown /work/:slug (renamed or unpublished in D1): fall back to the home page.
  useEffect(() => {
    if (portfolio && route.slug && !project) route.close();
  }, [portfolio, route.slug, route.close, project]);

  if (!portfolio) return <div className="h-[100dvh] bg-studio-mist" />;

  const { profile, socials } = portfolio;
  const owner = `${profile.firstName} ${profile.lastName}`;

  return (
    <>
      <div inert={caseOpen}>
        <LocalNav name={owner} onMenu={() => setMenuOpen(true)} />
        <main>
          <Hero profile={profile} socials={socials} />
          <About profile={profile} />
          <Impact stats={portfolio.stats} />
          <Ownership skills={portfolio.skills} role={profile.role} tagline={profile.tagline} />
          <Tools />
          <Work projects={portfolio.projects} onOpen={(slug) => route.open(slug)} />
          <Journey experience={portfolio.experience} />
          <Moments moments={portfolio.moments} />
          <Education
            education={portfolio.education}
            organizations={portfolio.organizations}
            certifications={portfolio.certifications}
          />
          <Research
            publications={portfolio.publications}
            owner={profile.fullName}
            profileUrl={socials.find((s) => s.url.includes("scholar.google."))?.url ?? null}
          />
          <Quote />
          <Quote id="quoteTan" />
          <Contact profile={profile} socials={socials} />
        </main>
        <Footer profile={profile} socials={socials} />
      </div>

      <MenuButton open={menuOpen} onToggle={() => setMenuOpen((open) => !open)} inert={caseOpen} />
      <MobileMenu open={menuOpen} onClose={() => setMenuOpen(false)} socials={socials} />

      <CaseStudy
        project={project}
        projects={portfolio.projects}
        owner={owner}
        onClose={route.close}
        onNavigate={(slug) => route.open(slug, { replace: true })}
      />
    </>
  );
}
