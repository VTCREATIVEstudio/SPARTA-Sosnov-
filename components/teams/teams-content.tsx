import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";

import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/feedback";
import { Container, Section, Stack } from "@/components/ui/layout-primitives";
import type { PublicTeamDetailDto, PublicTeamListItemDto } from "@/data-access/teams";
import type {
  PublicTeamDetailData,
  PublicTeamDetailState,
  PublicTeamsState,
} from "@/features/teams/teams-data";
import { getPlayerPositionLabel, getStaffRoleLabel } from "@/features/teams/teams-presentation";
import { getPublicMediaUrl } from "@/features/media/public-media";

import styles from "./teams-content.module.css";

function TeamImage({ team }: { team: Pick<PublicTeamListItemDto, "image" | "teamSeason"> }) {
  if (!team.image) return null;
  return (
    <div className={styles.teamImage}>
      <Image
        alt={team.image.altText ?? `Tým ${team.teamSeason.name}`}
        fill
        sizes="(min-width: 48rem) 32rem, 100vw"
        src={getPublicMediaUrl(team.image.objectPath)}
        unoptimized={team.image.mimeType === "image/svg+xml"}
      />
    </div>
  );
}

export function TeamsPageFrame({ children, teamName }: { children: ReactNode; teamName?: string }) {
  return (
    <Section className={styles.page}>
      <Container>
        <Stack gap="8">
          <Breadcrumbs
            items={[
              { href: "/", label: "Domů" },
              ...(teamName
                ? [{ href: "/tymy", label: "Týmy" }, { label: teamName }]
                : [{ label: "Týmy" }]),
            ]}
          />
          {children}
        </Stack>
      </Container>
    </Section>
  );
}

export function TeamsLoading({ detail = false }: { detail?: boolean }) {
  return (
    <TeamsPageFrame>
      <LoadingState
        title={detail ? "Načítání týmu" : "Načítání týmů"}
        message="Načítáme aktuální veřejná data."
      />
    </TeamsPageFrame>
  );
}

export function TeamsContent({ state }: { state: PublicTeamsState }) {
  return (
    <TeamsPageFrame>
      <header className={styles.heading}>
        <p className={styles.eyebrow}>SPARTA Sosnová</p>
        <h1>Týmy</h1>
        <p className={styles.lead}>Aktuální veřejné týmy klubu.</p>
      </header>
      {state.status === "error" ? (
        <ErrorState title="Týmy jsou dočasně nedostupné" message="Zkuste stránku načíst později." />
      ) : state.data.length === 0 ? (
        <EmptyState
          title="Žádný tým není zveřejněn"
          message="Aktuální veřejné týmy zde najdete po jejich zveřejnění."
        />
      ) : (
        <ul className={styles.teamGrid}>
          {state.data.map((team) => (
            <li className={styles.teamListItem} key={team.teamSeason.id}>
              <article className={styles.teamCard}>
                <TeamImage team={team} />
                <p className={styles.eyebrow}>{team.category}</p>
                <h2>{team.teamSeason.name}</h2>
                <p className={styles.meta}>Sezona {team.currentSeason.name}</p>
                {team.description ? <p className={styles.description}>{team.description}</p> : null}
                <Link className={styles.cardLink} href={`/tymy/${team.slug}`} prefetch={false}>
                  Detail týmu {team.teamSeason.name}
                </Link>
              </article>
            </li>
          ))}
        </ul>
      )}
    </TeamsPageFrame>
  );
}

function Competitions({ data }: { data: PublicTeamDetailData }) {
  return (
    <section aria-labelledby="competitions-title" className={styles.contentSection}>
      <h2 id="competitions-title">Soutěž</h2>
      {data.competitions.length ? (
        <ul className={styles.competitionList}>
          {data.competitions.map((edition) => (
            <li key={edition.id}>
              <strong>{edition.displayName}</strong>
              {edition.externalUrl ? (
                <a href={edition.externalUrl} rel="noopener noreferrer" target="_blank">
                  Oficiální stránka soutěže {edition.displayName}
                </a>
              ) : null}
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState
          title="Soutěž není zveřejněna"
          message="Ověřený soutěžní ročník pro tuto sezonu není k dispozici."
        />
      )}
    </section>
  );
}

function Staff({ team }: { team: PublicTeamDetailDto }) {
  // The legacy presidency role is awaiting reconciliation with the club's leadership records.
  const staff = team.staff.filter((member) => member.roleKey !== "president");
  return (
    <section aria-labelledby="staff-title" className={styles.contentSection}>
      <h2 id="staff-title">Realizační tým</h2>
      {staff.length ? (
        <ul className={styles.peopleGrid}>
          {staff.map((member) => (
            <li className={styles.personCard} key={`${member.id}-${member.roleKey}`}>
              <strong>{member.displayName}</strong>
              <span>{getStaffRoleLabel(member.roleKey)}</span>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState
          title="Realizační tým není zveřejněn"
          message="Ověřené složení realizačního týmu nyní není k dispozici."
        />
      )}
    </section>
  );
}

function Squad({ team }: { team: PublicTeamDetailDto }) {
  return (
    <section aria-labelledby="squad-title" className={styles.contentSection}>
      <h2 id="squad-title">Aktuální soupiska</h2>
      {team.players.length ? (
        <ul className={styles.peopleGrid}>
          {team.players.map((player) => (
            <li className={styles.playerCard} key={player.id}>
              <span className={styles.jerseyNumber}>
                <span className={styles.visuallyHidden}>Číslo dresu </span>
                {player.jerseyNumber ?? "–"}
              </span>
              <Link
                className={styles.playerIdentity}
                href={`/hraci/${player.slug}`}
                prefetch={false}
              >
                <strong>{player.displayName}</strong>
                <span>{getPlayerPositionLabel(player.position)}</span>
              </Link>
              {player.isCaptain ? <span className={styles.captain}>Kapitán</span> : null}
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState
          title="Soupiska není zveřejněna"
          message="Ověřená aktuální soupiska nyní není k dispozici."
        />
      )}
    </section>
  );
}

export function TeamDetailContent({ state }: { state: PublicTeamDetailState }) {
  if (state.status !== "ready") {
    const title = state.status === "not-found" ? "Tým nebyl nalezen" : "Tým je dočasně nedostupný";
    return (
      <TeamsPageFrame>
        <header className={styles.heading}>
          <p className={styles.eyebrow}>SPARTA Sosnová</p>
          <h1>{title}</h1>
        </header>
        <ErrorState
          title={
            state.status === "not-found" ? "Požadovaný tým neexistuje" : "Data týmu nelze načíst"
          }
          message={
            state.status === "not-found"
              ? "Zkontrolujte adresu stránky."
              : "Zkuste stránku načíst později."
          }
        />
      </TeamsPageFrame>
    );
  }

  const { team } = state.data;
  const description = team.teamSeason.description?.trim() || team.description?.trim() || null;
  return (
    <TeamsPageFrame teamName={team.teamSeason.name}>
      <header className={styles.detailHeader}>
        <div className={styles.detailIdentity}>
          <p className={styles.eyebrow}>{team.category}</p>
          <h1>{team.teamSeason.name}</h1>
          <p className={styles.season}>Sezona {team.currentSeason.name}</p>
          {description ? <p className={styles.lead}>{description}</p> : null}
        </div>
        <TeamImage team={team} />
      </header>
      <Competitions data={state.data} />
      <Staff team={team} />
      <Squad team={team} />
    </TeamsPageFrame>
  );
}
