import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";

import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { EmptyState, ErrorState } from "@/components/ui/feedback";
import { Container, Section, Stack } from "@/components/ui/layout-primitives";
import { Pagination } from "@/components/ui/pagination";
import type { PublicGalleryListItemDto, PublicGalleryPhotoDto } from "@/data-access/galleries";
import { getPublicMediaUrl } from "@/features/media/public-media";
import type { PublicGalleriesState, PublicGalleryState } from "@/features/galleries/galleries-data";

import styles from "./galleries-content.module.css";

const dateFormatter = new Intl.DateTimeFormat("cs-CZ", {
  dateStyle: "long",
  timeZone: "Europe/Prague",
});

function GalleryFrame({ children, title }: { children: ReactNode; title?: string }) {
  return (
    <Section className={styles.page}>
      <Container>
        <Stack gap="8">
          <Breadcrumbs
            items={[
              { href: "/", label: "Domů" },
              ...(title
                ? [{ href: "/galerie", label: "Galerie" }, { label: title }]
                : [{ label: "Galerie" }]),
            ]}
          />
          {children}
        </Stack>
      </Container>
    </Section>
  );
}

function GalleryImage({
  photo,
  priority = false,
}: {
  photo: PublicGalleryPhotoDto;
  priority?: boolean;
}) {
  return (
    <div className={styles.image}>
      <Image
        alt={photo.altText}
        fill
        priority={priority}
        sizes="(min-width: 64rem) 33vw, (min-width: 40rem) 50vw, 100vw"
        src={getPublicMediaUrl(photo.objectPath)}
        unoptimized={photo.mimeType === "image/svg+xml"}
      />
    </div>
  );
}

function GalleryCard({ gallery }: { gallery: PublicGalleryListItemDto }) {
  return (
    <article className={styles.card}>
      <Link
        aria-label={`Otevřít galerii: ${gallery.title}`}
        className={styles.cardLink}
        href={`/galerie/${encodeURIComponent(gallery.slug)}`}
      >
        <GalleryImage photo={gallery.cover} />
        <div className={styles.cardBody}>
          <p className={styles.meta}>
            <time dateTime={gallery.publishedAt}>
              {dateFormatter.format(new Date(gallery.publishedAt))}
            </time>
          </p>
          <h2>{gallery.title}</h2>
          {gallery.description ? <p>{gallery.description}</p> : null}
        </div>
      </Link>
    </article>
  );
}

export function GalleriesContent({ state }: { state: PublicGalleriesState }) {
  return (
    <GalleryFrame>
      <header className={styles.heading}>
        <p className={styles.eyebrow}>Fotografie z klubu</p>
        <h1>Galerie</h1>
        <p>Fotografie z dění fotbalového klubu SPARTA Sosnová.</p>
      </header>
      {state.status === "error" ? (
        <ErrorState
          title="Galerie jsou dočasně nedostupné"
          message="Zkuste stránku načíst později."
        />
      ) : null}
      {state.status === "empty" ? (
        <EmptyState
          title="Zatím bez fotografií"
          message="Galerie zde zveřejníme po jejich publikaci."
        />
      ) : null}
      {state.status === "not-found" ? (
        <EmptyState
          title="Tato stránka galerií neexistuje"
          message="Vyberte platnou stránku seznamu."
          action={<Link href="/galerie">Zpět na galerie</Link>}
        />
      ) : null}
      {state.status === "ready" ? (
        <>
          <ul aria-label="Seznam veřejných galerií" className={styles.grid}>
            {state.data.items.map((gallery) => (
              <li key={gallery.slug}>
                <GalleryCard gallery={gallery} />
              </li>
            ))}
          </ul>
          <Pagination
            currentPage={state.data.page}
            totalPages={state.data.totalPages}
            getHref={(page) => (page === 1 ? "/galerie" : `/galerie?page=${page}`)}
            label="Stránkování galerií"
          />
        </>
      ) : null}
    </GalleryFrame>
  );
}

export function GalleryContent({ state }: { state: PublicGalleryState }) {
  if (state.status !== "ready") {
    return (
      <GalleryFrame title="Galerie">
        <header className={styles.heading}>
          <h1>Galerie</h1>
        </header>
        <ErrorState
          title="Galerie je dočasně nedostupná"
          message="Zkuste stránku načíst později."
        />
      </GalleryFrame>
    );
  }
  const { data } = state;
  return (
    <GalleryFrame title={data.title}>
      <header className={styles.heading}>
        <p className={styles.eyebrow}>
          <time dateTime={data.publishedAt}>
            {dateFormatter.format(new Date(data.publishedAt))}
          </time>
        </p>
        <h1>{data.title}</h1>
        {data.description ? <p>{data.description}</p> : null}
      </header>
      {data.photos.length === 0 ? (
        <EmptyState
          title="Fotografie zatím nejsou k dispozici"
          message="Zkuste galerii navštívit později."
        />
      ) : (
        <ul aria-label={`Fotografie: ${data.title}`} className={styles.photoGrid}>
          {data.photos.map((photo, index) => (
            <li key={`${photo.objectPath}-${index}`}>
              <figure>
                <GalleryImage photo={photo} priority={index === 0} />
              </figure>
            </li>
          ))}
        </ul>
      )}
    </GalleryFrame>
  );
}
