import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";

import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { EmptyState, ErrorState } from "@/components/ui/feedback";
import { Container, Section, Stack } from "@/components/ui/layout-primitives";
import { Pagination } from "@/components/ui/pagination";
import type { PublicArticleListItemDto } from "@/data-access/articles";
import type { ClubContentBlock } from "@/features/club/club-presentation";
import { getPublicMediaUrl } from "@/features/media/public-media";
import type { PublicArticleState, PublicNewsState } from "@/features/articles/articles-data";

import styles from "./articles-content.module.css";

const dateFormatter = new Intl.DateTimeFormat("cs-CZ", {
  dateStyle: "long",
  timeZone: "Europe/Prague",
});

function NewsFrame({ children, title }: { children: ReactNode; title?: string }) {
  return (
    <Section className={styles.page}>
      <Container>
        <Stack gap="8">
          <Breadcrumbs
            items={[
              { href: "/", label: "Domů" },
              ...(title
                ? [{ href: "/novinky", label: "Novinky" }, { label: title }]
                : [{ label: "Novinky" }]),
            ]}
          />
          {children}
        </Stack>
      </Container>
    </Section>
  );
}

function Cover({
  article,
  priority = false,
}: {
  article: PublicArticleListItemDto;
  priority?: boolean;
}) {
  if (!article.cover) return null;
  return (
    <div className={styles.cover}>
      <Image
        alt={article.cover.altText?.trim() || ""}
        fill
        priority={priority}
        sizes="(min-width: 64rem) 48rem, (min-width: 40rem) 50vw, 100vw"
        src={getPublicMediaUrl(article.cover.objectPath)}
        unoptimized={article.cover.mimeType === "image/svg+xml"}
      />
    </div>
  );
}

function ArticleMeta({ article }: { article: PublicArticleListItemDto }) {
  return (
    <p className={styles.meta}>
      {article.category.name} ·{" "}
      <time dateTime={article.publishedAt}>
        {dateFormatter.format(new Date(article.publishedAt))}
      </time>
    </p>
  );
}

function Block({ block }: { block: ClubContentBlock }) {
  switch (block.type) {
    case "heading":
      return <h2>{block.text}</h2>;
    case "paragraph":
      return <p>{block.text}</p>;
    case "list":
      return (
        <ul>
          {block.items.map((item, index) => (
            <li key={index}>{item}</li>
          ))}
        </ul>
      );
    case "link":
      return (
        <p>
          <a href={block.href} rel="noopener noreferrer">
            {block.label}
          </a>
        </p>
      );
  }
}

export function NewsContent({ state }: { state: PublicNewsState }) {
  return (
    <NewsFrame>
      <header className={styles.heading}>
        <p className={styles.eyebrow}>Ze života klubu</p>
        <h1>Novinky</h1>
        <p>Publikované zprávy fotbalového klubu SPARTA Sosnová.</p>
      </header>
      {state.status === "error" ? (
        <ErrorState
          title="Novinky jsou dočasně nedostupné"
          message="Zkuste stránku načíst později."
        />
      ) : null}
      {state.status === "empty" ? (
        <EmptyState
          title="Zatím bez novinek"
          message="První ověřené klubové novinky zde zveřejníme po jejich publikaci."
        />
      ) : null}
      {state.status === "not-found" ? (
        <EmptyState
          title="Tato stránka novinek neexistuje"
          message="Vyberte platnou stránku seznamu."
          action={<Link href="/novinky">Zpět na novinky</Link>}
        />
      ) : null}
      {state.status === "ready" ? (
        <>
          <ul className={styles.grid}>
            {state.data.items.map((article) => (
              <li key={article.slug}>
                <article className={styles.card}>
                  <Cover article={article} />
                  <ArticleMeta article={article} />
                  <h2>
                    <Link href={`/novinky/${encodeURIComponent(article.slug)}`}>
                      {article.title}
                    </Link>
                  </h2>
                  <p>{article.excerpt}</p>
                </article>
              </li>
            ))}
          </ul>
          <Pagination
            currentPage={state.data.page}
            totalPages={state.data.totalPages}
            getHref={(page) => (page === 1 ? "/novinky" : `/novinky?page=${page}`)}
            label="Stránkování novinek"
          />
        </>
      ) : null}
    </NewsFrame>
  );
}

export function ArticleContent({ state }: { state: PublicArticleState }) {
  if (state.status !== "ready") {
    return (
      <NewsFrame title="Článek">
        <header className={styles.heading}>
          <h1>Článek</h1>
        </header>
        <ErrorState title="Článek je dočasně nedostupný" message="Zkuste stránku načíst později." />
      </NewsFrame>
    );
  }
  const article = state.data;
  return (
    <NewsFrame title={article.title}>
      <article className={styles.article}>
        <header className={styles.heading}>
          <ArticleMeta article={article} />
          <h1>{article.title}</h1>
          <p className={styles.lead}>{article.excerpt}</p>
        </header>
        <Cover article={article} priority />
        <div className={styles.body}>
          {state.body.blocks.map((block, index) => (
            <Block block={block} key={index} />
          ))}
        </div>
        {article.team || article.match ? (
          <aside aria-label="Související odkazy" className={styles.related}>
            <h2>Související</h2>
            <ul>
              {article.team ? (
                <li>
                  <Link href={`/tymy/${encodeURIComponent(article.team.slug)}`}>
                    Tým: {article.team.name}
                  </Link>
                </li>
              ) : null}
              {article.match ? (
                <li>
                  <Link href={`/zapasy/${encodeURIComponent(article.match.slug)}`}>
                    Zápas: {article.match.label}
                  </Link>
                </li>
              ) : null}
            </ul>
          </aside>
        ) : null}
      </article>
    </NewsFrame>
  );
}
