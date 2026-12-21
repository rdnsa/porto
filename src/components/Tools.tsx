import { useT } from "../lib/prefs";
import { SectionHeading } from "./ui";

// [name, file in /public/tools]. Logos are used as masks, so they take the ink colour in both themes.
const TOOLS: [string, string][] = [
  ["Jira", "jira.svg"],
  ["Confluence", "confluence.svg"],
  ["Notion", "notion.svg"],
  ["Lark", "lark.png"],
  ["Figma", "figma.svg"],
  ["Google Analytics", "googleanalytics.svg"],
  ["Search Console", "googlesearchconsole.svg"],
  ["VS Code", "visualstudiocode.svg"],
  ["Antigravity", "antigravity.svg"],
  ["Hermes Agent", "hermes-agent.svg"],
  ["Orca", "orca.png"],
  ["GitHub", "github.svg"],
  ["Postman", "postman.svg"],
  ["Docker", "docker.svg"],
  ["Kubernetes", "kubernetes.svg"],
  ["Cloudflare", "cloudflare.svg"],
  ["Google Cloud", "googlecloud.svg"],
  ["PostgreSQL", "postgresql.svg"],
  ["MySQL", "mysql.svg"],
  ["Redis", "redis.svg"],
  ["MongoDB", "mongodb.svg"],
  ["TypeScript", "typescript.svg"],
  ["React", "react.svg"],
  ["Node.js", "nodedotjs.svg"],
  ["Tailwind CSS", "tailwindcss.svg"],
  ["Hono", "hono.svg"],
  ["Laravel", "laravel.svg"],
  ["Go", "go.svg"],
  ["Rust", "rust.svg"],
  ["Python", "python.svg"],
  ["Xcode", "xcode.svg"],
  ["Android Studio", "androidstudio.svg"],
  ["Flutter", "flutter.svg"],
];

const per = Math.ceil(TOOLS.length / 3);
const ROWS = [0, 1, 2].map((r) => TOOLS.slice(r * per, (r + 1) * per));

export function Tools() {
  const t = useT();
  return (
    <section aria-labelledby="tools-title" className="bg-gallery-white py-[90px] sm:py-32">
      <div className="page">
        <SectionHeading id="tools-title" kicker={t("tools.kicker")} title={t("tools.title")} aside={t("tools.aside")} />
      </div>

      <ul className="sr-only">
        {TOOLS.map(([name]) => (
          <li key={name}>{name}</li>
        ))}
      </ul>

      {/* Three rows, alternating direction; each holds its list twice so the loop is seamless. */}
      <div
        aria-hidden
        className="tools-marquee mt-12 space-y-10 overflow-hidden sm:space-y-14 lg:mt-16"
        style={{ maskImage: "linear-gradient(to right, transparent, #000 10%, #000 90%, transparent)" }}
      >
        {ROWS.map((row, r) => (
          <div key={r} className="marquee flex w-max">
            {[...row, ...row].map(([name, file], i) => (
              <div key={i} className="flex w-32 shrink-0 flex-col items-center gap-3 text-ink/80 sm:w-[216px]">
                <span className="tool-logo size-12 shrink-0 bg-current sm:size-16" style={{ maskImage: `url(/tools/${file})` }} />
                <span className="font-display text-body-sm font-medium whitespace-nowrap sm:text-body">{name}</span>
              </div>
            ))}
          </div>
        ))}
      </div>
    </section>
  );
}
