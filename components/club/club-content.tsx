import Image from "next/image";
import type { ReactNode } from "react";

import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { ActionLink } from "@/components/ui/action";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/feedback";
import { Container, Section, Stack } from "@/components/ui/layout-primitives";
import type { PublicClubPageDto, PublicSiteSettingsDto } from "@/data-access/site";
import type { PublicSection } from "@/features/club/club-data";
import { createContactPresentation, parseClubBody } from "@/features/club/club-presentation";

import styles from "./club-content.module.css";

export function ClubPageFrame({
  children,
  contact = false,
}: {
  children: ReactNode;
  contact?: boolean;
}) {
  const title = contact ? "Kontakt" : "O klubu";
  return (
    <Section className={styles.page}>
      <Container>
        <Stack gap="8">
          <Breadcrumbs items={[{ href: "/", label: "Domů" }, { label: title }]} />
          <header className={styles.heading}>
            <p className={styles.eyebrow}>SPARTA Sosnová</p>
            <h1>{title}</h1>
            <p className={styles.lead}>
              {contact ? "Oficiální kontaktní údaje klubu." : "Klubové informace a identita."}
            </p>
          </header>
          {children}
        </Stack>
      </Container>
    </Section>
  );
}

export function ClubDataUnavailable() {
  return (
    <ErrorState
      title="Data webu jsou dočasně nedostupná"
      message="Zkuste stránku načíst později."
    />
  );
}

export function ClubPageLoading({ contact = false }: { contact?: boolean }) {
  return (
    <ClubPageFrame contact={contact}>
      <LoadingState title="Načítání údajů" message="Načítáme klubové informace." />
    </ClubPageFrame>
  );
}

function ClubText({ about }: { about: PublicClubPageDto | null }) {
  const body = about ? parseClubBody(about.body) : { status: "empty" as const };
  if (body.status === "invalid") {
    return (
      <ErrorState
        title="Klubový text je dočasně nedostupný"
        message="Zkuste stránku načíst později."
      />
    );
  }
  if (body.status === "empty") {
    return (
      <EmptyState
        title="Další informace zatím nejsou zveřejněny"
        message="Podrobnější představení klubu zde najdete po jeho zveřejnění."
      />
    );
  }
  return (
    <section className={styles.prose} aria-label="Představení klubu">
      <h2>{about?.title}</h2>
      {body.blocks.map((block, index) => {
        switch (block.type) {
          case "heading":
            return <h3 key={index}>{block.text}</h3>;
          case "paragraph":
            return <p key={index}>{block.text}</p>;
          case "list":
            return (
              <ul key={index}>
                {block.items.map((item, itemIndex) => (
                  <li key={itemIndex}>{item}</li>
                ))}
              </ul>
            );
          case "link":
            return (
              <p key={index}>
                <a href={block.href} rel="noopener noreferrer">
                  {block.label}
                </a>
              </p>
            );
        }
      })}
    </section>
  );
}

export function ClubContent({
  settings,
  about,
}: {
  settings: PublicSection<PublicSiteSettingsDto>;
  about: PublicSection<PublicClubPageDto | null>;
}) {
  return (
    <ClubPageFrame>
      {settings.status === "ready" ? (
        <section className={styles.identity} aria-label="Identita klubu">
          <div>
            <p className={styles.eyebrow}>Fotbalový klub</p>
            <h2>{settings.data.officialName}</h2>
            {settings.data.foundedYear !== null ? (
              <p className={styles.year}>Založeno {settings.data.foundedYear}</p>
            ) : null}
          </div>
          <Image
            alt=""
            className={styles.crest}
            height={200}
            width={200}
            src="/brand/logo-sparta-sosnova-reversed.svg"
          />
        </section>
      ) : (
        <ClubDataUnavailable />
      )}
      {about.status === "ready" ? (
        <ClubText about={about.data} />
      ) : settings.status === "ready" ? (
        <ErrorState
          title="Klubový text je dočasně nedostupný"
          message="Zkuste stránku načíst později."
        />
      ) : null}
      <div>
        <ActionLink href="/kontakt">Kontaktní údaje klubu</ActionLink>
      </div>
    </ClubPageFrame>
  );
}

export function ContactContent({ settings }: { settings: PublicSection<PublicSiteSettingsDto> }) {
  if (settings.status === "error")
    return (
      <ClubPageFrame contact>
        <ClubDataUnavailable />
      </ClubPageFrame>
    );
  const contact = createContactPresentation(settings.data);
  const hasContact =
    contact.addressLines.length || contact.email || contact.phone || contact.socialLinks.length;
  return (
    <ClubPageFrame contact>
      <h2>{settings.data.officialName}</h2>
      {hasContact ? (
        <div className={styles.contacts}>
          {contact.addressLines.length ? (
            <section className={styles.contactCard} aria-labelledby="address-title">
              <h3 id="address-title">Adresa</h3>
              <address>
                {contact.addressLines.map((line, index) => (
                  <p key={index}>{line}</p>
                ))}
              </address>
            </section>
          ) : null}
          {contact.email ? (
            <section className={styles.contactCard} aria-labelledby="email-title">
              <h3 id="email-title">E-mail</h3>
              <a href={contact.email.href}>{contact.email.label}</a>
            </section>
          ) : null}
          {contact.phone ? (
            <section className={styles.contactCard} aria-labelledby="phone-title">
              <h3 id="phone-title">Telefon</h3>
              <a href={contact.phone.href}>{contact.phone.label}</a>
            </section>
          ) : null}
          {contact.socialLinks.length ? (
            <section className={styles.contactCard} aria-labelledby="social-title">
              <h3 id="social-title">Sociální sítě</h3>
              <ul>
                {contact.socialLinks.map((link, index) => (
                  <li key={index}>
                    <a href={link.url} rel="noopener noreferrer">
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>
      ) : (
        <EmptyState
          title="Kontaktní údaje zatím nejsou zveřejněny"
          message="Oficiální kontakty zde najdete po jejich zveřejnění."
        />
      )}
      <div>
        <ActionLink href="/klub" variant="secondary">
          O klubu
        </ActionLink>
      </div>
    </ClubPageFrame>
  );
}
