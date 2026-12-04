import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";

import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/feedback";
import { Container, Section, Stack } from "@/components/ui/layout-primitives";
import { Pagination } from "@/components/ui/pagination";
import type { PublicPlayerDto } from "@/data-access/players";
import { getPublicMediaUrl } from "@/features/media/public-media";
import type { PublicPlayerState, PublicPlayersState } from "@/features/players/players-data";
import { getPlayerPositionLabel } from "@/features/teams/teams-presentation";

import styles from "./players-content.module.css";

const playersPerPage = 12;

function PlayerPhoto({ player }: { player: PublicPlayerDto }) {
  const { photo } = player;
  return (
    <div className={styles.photo}>
      {photo ? (
        <Image
          alt={photo.altText?.trim() || `Fotografie hráče ${player.displayName}`}
          fill
          sizes="(min-width: 48rem) 16rem, 100vw"
          src={getPublicMediaUrl(photo.objectPath)}
          unoptimized={photo.mimeType === "image/svg+xml"}
        />
      ) : (
        <svg
          aria-hidden="true"
          className={styles.silhouette}
          data-player-silhouette=""
          focusable="false"
          viewBox="0 0 80 80"
        >
          <circle cx="40" cy="26" r="15" />
          <path d="M12 68c0-15 12-25 28-25s28 10 28 25v4H12Z" />
        </svg>
      )}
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

export function PlayersContent({
  currentPage = 1,
  state,
}: {
  currentPage?: number | null;
  state: PublicPlayersState;
}) {
  const totalPages = state.status === "ready" ? Math.ceil(state.data.length / playersPerPage) : 0;
  const pagePlayers =
    state.status === "ready" && currentPage && currentPage <= totalPages
      ? state.data.slice((currentPage - 1) * playersPerPage, currentPage * playersPerPage)
      : [];
  const teamGroups =
    state.status === "ready"
      ? pagePlayers
          .reduce<
            {
              key: string;
              label: string;
              players: {
                player: PublicPlayerDto;
                memberships: PublicPlayerDto["memberships"][number][];
              }[];
            }[]
          >((groups, player) => {
            for (const membership of player.memberships) {
              const groupKey = `team:${membership.teamSlug}`;
              let group = groups.find((item) => item.key === groupKey);
              if (!group) {
                group = { key: groupKey, label: membership.teamName, players: [] };
                groups.push(group);
              }
              let playerEntry = group.players.find((item) => item.player.slug === player.slug);
              if (!playerEntry) {
                playerEntry = { player, memberships: [] };
                group.players.push(playerEntry);
              }
              playerEntry.memberships = [...playerEntry.memberships, membership];
            }
            return groups;
          }, [])
          .sort(
            (left, right) =>
              left.label.localeCompare(right.label, "cs") || left.key.localeCompare(right.key),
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
      ) : currentPage === null ? (
        <ErrorState
          title="Číslo strany není platné"
          message="Otevřete soupisku znovu od první strany."
          action={
            <Link className={styles.link} href="/hraci">
              Soupiska hráčů
            </Link>
          }
        />
      ) : currentPage > totalPages ? (
        <EmptyState
          title="Tato strana soupisky není dostupná"
          message="Vyberte dostupnou stranu nebo se vraťte na začátek soupisky."
          action={
            <Link className={styles.link} href="/hraci">
              První strana
            </Link>
          }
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
                {group.players.map(({ player, memberships }) => (
                  <li key={player.slug}>
                    <article className={styles.card}>
                      <PlayerPhoto player={player} />
                      <h3>{player.displayName}</h3>
                      <ul
                        className={styles.teamList}
                        aria-label={`Aktuální týmy hráče ${player.displayName}`}
                      >
                        {memberships.map((membership, membershipIndex) => (
                          <li
                            key={`${membership.teamSlug}-${membership.seasonName}-${membershipIndex}`}
                          >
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
          <Pagination
            currentPage={currentPage}
            getHref={(page) => (page === 1 ? "/hraci" : `/hraci?page=${page}`)}
            label="Stránkování soupisky hráčů"
            totalPages={totalPages}
          />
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
