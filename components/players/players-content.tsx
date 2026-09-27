import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";

import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/feedback";
import { Container, Section, Stack } from "@/components/ui/layout-primitives";
import type { PublicPlayerDto } from "@/data-access/players";
import { getPublicMediaUrl } from "@/features/media/public-media";
import type { PublicPlayerState, PublicPlayersState } from "@/features/players/players-data";
import { getPlayerPositionLabel } from "@/features/teams/teams-presentation";

import styles from "./players-content.module.css";

function PlayerPhoto({ player }: { player: PublicPlayerDto }) {
  if (!player.photo) return null;
  return (
    <div className={styles.photo}>
      <Image
        alt={player.photo.altText?.trim() || `Fotografie hráče ${player.displayName}`}
        fill
        sizes="(min-width: 48rem) 16rem, 50vw"
        src={getPublicMediaUrl(player.photo.objectPath)}
        unoptimized={player.photo.mimeType === "image/svg+xml"}
      />
    </div>
  );
}

export function PlayersPageFrame({
  children,
  playerName,
}: {
  children: ReactNode;
  playerName?: string;
}) {
  return (
    <Section className={styles.page}>
      <Container>
        <Stack gap="8">
          <Breadcrumbs
            items={[
              { href: "/", label: "Domů" },
              ...(playerName
                ? [{ href: "/hraci", label: "Hráči" }, { label: playerName }]
                : [{ label: "Hráči" }]),
            ]}
          />
          {children}
        </Stack>
      </Container>
    </Section>
  );
}

export function PlayersLoading({ detail = false }: { detail?: boolean }) {
  return (
    <PlayersPageFrame>
      <LoadingState
        title={detail ? "Načítání hráče" : "Načítání hráčů"}
        message="Načítáme aktuální veřejná data."
      />
    </PlayersPageFrame>
  );
}

export function PlayersContent({ state }: { state: PublicPlayersState }) {
  const teamGroups =
    state.status === "ready"
      ? state.data.reduce<{ key: string; label: string; players: PublicPlayerDto[] }[]>(
          (groups, player) => {
            const teamKeys = [
              ...new Set(player.memberships.map((membership) => membership.teamSlug)),
            ];
            const groupKey = teamKeys.length === 1 ? `team:${teamKeys[0]}` : "multi:teams";
            const label =
              teamKeys.length === 1
                ? (player.memberships.find(
                    (membership) => `team:${membership.teamSlug}` === groupKey,
                  )?.teamName ?? "Aktuální tým")
                : "Více týmů";
            const group = groups.find((item) => item.key === groupKey);
            if (group) group.players.push(player);
            else groups.push({ key: groupKey, label, players: [player] });
            return groups;
          },
          [],
        )
      : [];

  return (
    <PlayersPageFrame>
      <header className={styles.heading}>
        <p className={styles.eyebrow}>SPARTA Sosnová</p>
        <h1>Hráči</h1>
        <p>Aktuální veřejné hráčské profily klubu.</p>
      </header>
      {state.status === "error" ? (
        <ErrorState
          title="Hráči jsou dočasně nedostupní"
          message="Zkuste stránku načíst později."
        />
      ) : state.data.length === 0 ? (
        <EmptyState
          title="Žádný hráč není zveřejněn"
          message="Aktuální hráče zde najdete po jejich zveřejnění."
        />
      ) : (
        <div className={styles.groups}>
          {teamGroups.map((group) => (
            <section
              aria-labelledby={`team-${group.key}`}
              className={styles.teamGroup}
              key={group.key}
            >
              <h2 id={`team-${group.key}`} className={styles.groupHeading}>
                {group.label}
              </h2>
              <ul className={styles.grid}>
                {group.players.map((player) => (
                  <li key={player.slug}>
                    <article className={styles.card}>
                      <PlayerPhoto player={player} />
                      <h3>{player.displayName}</h3>
                      <ul
                        className={styles.teamList}
                        aria-label={`Aktuální týmy hráče ${player.displayName}`}
                      >
                        {player.memberships.map((membership) => (
                          <li key={`${membership.teamSlug}-${membership.seasonName}`}>
                            <strong>{membership.teamName}</strong> · {membership.seasonName}
                            <span>
                              {getPlayerPositionLabel(membership.position)}
                              {membership.jerseyNumber !== null
                                ? ` · Číslo dresu ${membership.jerseyNumber}`
                                : ""}
                            </span>
                          </li>
                        ))}
                      </ul>
                      <Link className={styles.link} href={`/hraci/${player.slug}`} prefetch={false}>
                        Profil hráče {player.displayName}
                      </Link>
                    </article>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </PlayersPageFrame>
  );
}

export function PlayerDetailContent({ state }: { state: PublicPlayerState }) {
  if (state.status !== "ready") {
    return (
      <PlayersPageFrame>
        <h1>
          {state.status === "not-found" ? "Hráč nebyl nalezen" : "Hráč je dočasně nedostupný"}
        </h1>
        <ErrorState
          title={
            state.status === "not-found" ? "Požadovaný hráč neexistuje" : "Data hráče nelze načíst"
          }
          message={
            state.status === "not-found"
              ? "Zkontrolujte adresu stránky."
              : "Zkuste stránku načíst později."
          }
        />
      </PlayersPageFrame>
    );
  }
  const { data: player } = state;
  return (
    <PlayersPageFrame playerName={player.displayName}>
      <header className={styles.detailHeader}>
        <div>
          <p className={styles.eyebrow}>Hráč SPARTY Sosnová</p>
          <h1>{player.displayName}</h1>
        </div>
        <PlayerPhoto player={player} />
      </header>
      <section aria-labelledby="membership-heading" className={styles.memberships}>
        <h2 id="membership-heading">Aktuální týmy</h2>
        <ul className={styles.membershipList}>
          {player.memberships.map((membership) => (
            <li className={styles.membership} key={membership.teamSlug}>
              <h3>
                <Link className={styles.teamLink} href={`/tymy/${membership.teamSlug}`}>
                  {membership.teamName}
                </Link>
              </h3>
              <p>Sezona {membership.seasonName}</p>
              <p>{getPlayerPositionLabel(membership.position)}</p>
              {membership.jerseyNumber !== null ? (
                <p>Číslo dresu {membership.jerseyNumber}</p>
              ) : null}
              {membership.isCaptain ? <p>Kapitán</p> : null}
            </li>
          ))}
        </ul>
      </section>
    </PlayersPageFrame>
  );
}
