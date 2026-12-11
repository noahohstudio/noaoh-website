import { editable } from "@/components/editLine";
import { EditCopy } from "@/components/EditCopy";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getProject, nextProject, projects, published } from "@/content/projects";
import { Nav } from "@/components/Nav";
import { Media } from "@/components/Media";
import { RunIn, StorySection, TONES, WORDS, type Notes, type Tone, type Words } from "@/components/StorySection";
import { CategorySection } from "@/components/CategorySection";
import { CLOSE_WAYS, Close, type CloseWay } from "@/components/Close";
import { ReadMore } from "@/components/ReadMore";
import { FlipText } from "@/components/Flip";
import { Reveal } from "@/components/Reveal";
import { Footer } from "@/components/Footer";
import styles from "@/components/CaseStudy.module.css";

type Props = { params: Promise<{ slug: string }>; searchParams?: Promise<{ words?: string; tone?: string; notes?: string; close?: string }> };

export function generateStaticParams() {
  return published.map((project) => ({ slug: project.slug })); // the ones coming soon have no page
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const project = getProject((await params).slug);
  return project ? { title: project.title, description: project.summary } : {};
}

// Told the way case-studies/FORMAT.md describes: impact first, then the story
// in headlines, then what was learned and who did what.
export default async function CaseStudy({ params, searchParams }: Props) {
  const { slug } = await params;
  // The words sit as J (StorySection.tsx), picked Nov 30. On the local server only, ?words=a to i shows one of the ways
  // passed over, and ?tone=a or c or ?notes=body one of J's own (Noah, Nov 29 and 30). A production build never reads
  // them, so the pages stay static.
  let words: Words | undefined;
  let tone: Tone | undefined;
  let notes: Notes | undefined;
  let close: CloseWay | undefined;
  if (process.env.NODE_ENV !== "production") {
    const asked = await searchParams;
    words = WORDS.find((w) => w === asked?.words);
    tone = TONES.find((t) => t === asked?.tone);
    notes = asked?.notes === "body" ? "body" : undefined;
    close = CLOSE_WAYS.find((c) => c === asked?.close);
  }
  const project = getProject(slug);
  // A locked case study has no page live, so its address goes home, for now, rather than to "page not found" (Noah,
  // Nov 25, of noaoh.com/work/gouache: "Go to Home"). For now, so a 307: the address comes back when it's unlocked
  if (!project && projects.some((p) => p.slug === slug && p.locked)) redirect("/");
  if (!project) notFound();

  const { impact, story } = project;
  const next = nextProject(slug);
  const index = [
    { id: "impact", title: "Impact" },
    // Told in its core categories when it has them (Noah, Nov 28), so only those are listed
    ...(project.categories ?? story.map((section) => ({ id: section.id, name: section.label }))).map((c) => ({ id: c.id, title: c.name })),
    { id: "looking-back", title: "Lessons learned" },
  ];

  const cover = (
    <div className={styles.cover}>
      <Media media={project.cover} priority />
    </div>
  );

  // The summary stays for search and sharing, not on the page: the title and the hero say it. The
  // sections are listed once, in the nav's dial; the index that sat under the hero went (Noah, Oct 25)
  return (
    <>
      <Nav current="work" sections={[{ id: "main", title: project.title }, ...index]} />
      <main id="main" className={styles.page}>
        {/* The title, then its facts in one quiet line, each label beside its value, after Roy's (Noah kept this of
            three options, Oct 27) */}
        <header className={styles.head}>
          <h1 className={styles.title} data-text="display">{project.title}</h1>
          <dl className={styles.slate} data-text="small">
            {project.slate.map((item) => (
              <div key={item.label}>
                <dt>{item.label}</dt>
                <dd>{editable(`Slate · ${item.label}`, item.value)}</dd>
              </div>
            ))}
          </dl>
        </header>
        {cover}

        <div className={styles.body}>
          <article className={styles.story}>
            {/* Impact's words sit as every section's do (StorySection.tsx, J; Noah, Nov 30): its name run into the
                headline, the context and proof on the right, Read more's categories set as the name is */}
            <section id="impact" data-words="j" data-notes="title">
              <div className={styles.words}>
                <h2 className={styles.headline} data-text="title">
                  <RunIn label="Impact" />
                  {editable("Impact · Headline", impact.headline)}
                </h2>
                <p className={styles.text} data-text="body">
                  {editable("Impact · Context", impact.context)}
                </p>
                {impact.proof.length > 0 && (
                  <ul className={styles.proof}>
                    {impact.proof.map((point, i) => (
                      <li key={i}>{editable(`Impact · Proof ${i + 1}`, point)}</li>
                    ))}
                  </ul>
                )}
                {/* Why it's set where it is, when a case study says (Wispr × STEM's, Dec 11): the products' icons where Read
                    more's categories sit, the why on the paragraph's line */}
                {impact.why && (
                  <div className={styles.why}>
                    <p className={styles.whyIcons}>
                      {impact.why.icons.map((icon) => (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img key={icon.src} src={icon.src} alt={icon.alt} width={48} height={48} />
                      ))}
                    </p>
                    <p className={styles.whyText} data-text="body">
                      <span className={styles.whyLabel}>{impact.why.label}.</span> {editable("Impact · Why", impact.why.text)}
                    </p>
                  </div>
                )}
                {impact.more && impact.more.length > 0 && (
                  <ReadMore>
                    <dl>
                      {impact.more.map((note) => (
                        <div key={note.label}>
                          <dt data-text="title">{note.label}</dt>
                          <dd>{editable(`Impact · Read more · ${note.label}`, note.text)}</dd>
                        </div>
                      ))}
                    </dl>
                  </ReadMore>
                )}
              </div>
            </section>

            {project.categories
              ? project.categories.map((category) => <CategorySection key={category.id} project={project} category={category} words={words} tone={tone} notes={notes} />)
              : story.map((section, i) => <StorySection key={section.id} section={section} words={words} n={i + 1} tone={tone} notes={notes} />)}

            {/* The close (Close.tsx), A, a sheet on J's line (Noah, Nov 30: "liking A"); on the local server the panel it
                replaced and the ways passed over, with ?close=today, b or c */}
            <Close project={project} way={close} />
          </article>
        </div>

        <section className={styles.next} aria-label="Next case study">
          <Reveal>
            <Link href={`/work/${next.slug}`} className={styles.nextLink}>
              <Media media={next.cover} ratio={next.card} shadow controls={false} />
              <p className={styles.nextCaption} data-text="small">
                <span className={styles.nextLabel}>
                  <FlipText text="Next" />
                </span>{" "}
                <FlipText text={next.title} />
              </p>
            </Link>
          </Reveal>
        </section>
      </main>
      {/* Edit copy, on the local server only (Noah, Nov 29) */}
      {process.env.NODE_ENV !== "production" && <EditCopy />}
      <Footer />
    </>
  );
}
