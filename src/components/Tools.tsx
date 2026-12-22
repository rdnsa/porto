import type { MessageKey } from "../lib/i18n";
import { useT } from "../lib/prefs";
import { SectionHeading } from "./ui";

// One marquee row per group: [i18n key of its label, [name, file in /public/tools][]].
// Logos are used as masks, so they take the ink colour in both themes.
const GROUPS: [MessageKey, [string, string][]][] = [
  [
    "tools.pm",
    [
      ["Jira", "jira.svg"],
      ["Confluence", "confluence.svg"],
      ["Notion", "notion.svg"],
      ["Lark", "lark.png"],
      ["Figma", "figma.svg"],
      ["Google Analytics", "googleanalytics.svg"],
      ["Search Console", "googlesearchconsole.svg"],
    ],
  ],
  [
    "tools.code",
    [
      ["VS Code", "visualstudiocode.svg"],
      ["Antigravity", "antigravity.svg"],
      ["Hermes Agent", "hermes-agent.svg"],
      ["Orca", "orca.png"],
      ["GitHub", "github.svg"],
      ["Postman", "postman.svg"],
      ["Xcode", "xcode.svg"],
      ["Android Studio", "androidstudio.svg"],
    ],
  ],
  [
    "tools.stack",
    [
      ["TypeScript", "typescript.svg"],
      ["React", "react.svg"],
      ["Node.js", "nodedotjs.svg"],
      ["Tailwind CSS", "tailwindcss.svg"],
      ["Hono", "hono.svg"],
      ["Laravel", "laravel.svg"],
      ["Go", "go.svg"],
      ["Rust", "rust.svg"],
      ["Python", "python.svg"],
      ["Flutter", "flutter.svg"],
      ["Docker", "docker.svg"],
      ["Kubernetes", "kubernetes.svg"],
      ["Cloudflare", "cloudflare.svg"],
      ["Google Cloud", "googlecloud.svg"],
      ["PostgreSQL", "postgresql.svg"],
      ["MySQL", "mysql.svg"],
      ["Redis", "redis.svg"],
      ["MongoDB", "mongodb.svg"],
    ],
  ],
];

// Short rows are repeated so one pass is wider than any screen (no gap in the loop),
// and every row moves at the same speed: duration grows with its length.
const ROWS = GROUPS.map(([label, tools]) => {
  let pass = tools;
  while (pass.length < 14) pass = pass.concat(tools);
  return { label, tools, pass, seconds: pass.length * 2.5 };
});

export function Tools() {
  const t = useT();
  return (
    <section aria-labelledby="tools-title" className="bg-gallery-white py-[90px] sm:py-32">
      <div className="page">
        <SectionHeading id="tools-title" kicker={t("tools.kicker")} title={t("tools.title")} aside={t("tools.aside")} />
      </div>

      <div className="tools-marquee mt-12 space-y-10 sm:space-y-14 lg:mt-16">
        {ROWS.map(({ label, tools, pass, seconds }) => (
          <div key={label}>
            <div className="page">
              <h3 className="text-kicker text-slate">{t(label)}</h3>
              <ul className="sr-only">
                {tools.map(([name]) => (
                  <li key={name}>{name}</li>
                ))}
              </ul>
            </div>
            {/* Each row holds its pass twice so the loop is seamless; every other row runs the other way. */}
            <div
              aria-hidden
              className="mt-5 overflow-hidden sm:mt-6"
              style={{ maskImage: "linear-gradient(to right, transparent, #000 10%, #000 90%, transparent)" }}
            >
              <div className="marquee flex w-max" style={{ animationDuration: `${seconds}s` }}>
                {[...pass, ...pass].map(([name, file], i) => (
                  <div key={i} className="flex w-32 shrink-0 flex-col items-center gap-3 text-ink/80 sm:w-[216px]">
                    <span className="tool-logo size-12 shrink-0 bg-current sm:size-16" style={{ maskImage: `url(/tools/${file})` }} />
                    <span className="font-display text-body-sm font-medium whitespace-nowrap sm:text-body">{name}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
