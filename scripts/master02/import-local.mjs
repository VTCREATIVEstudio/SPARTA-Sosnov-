import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";

import { parseCsv, SOURCE_HASHES, validateMaster02Data } from "./source-contract.mjs";

const { Client } = pg;
pg.types.setTypeParser(1114, (value) => value.replace(" ", "T"));
const localPorts = new Set(["54322", "55322"]);
const directory = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../");
const sourceDirectory = path.join(directory, "deliverables", "sources");
const partnerAssetPaths = {
  "avej-vending": "public/partners/avej-vending.svg",
  "obec-sosnova": "public/partners/obec-sosnova.svg",
  "vt-creative-studio": "public/partners/vt-creative.svg",
};
const explicitOpponentAliases = new Map([
  ["tj sokol zahrádky", "zahrádky"],
  ["fk brniště", "brniště"],
]);

export function requireLocalTarget(
  args,
  databaseUrl = process.env.MASTER02_LOCAL_DATABASE_URL ??
    "postgresql://postgres:postgres@127.0.0.1:54322/postgres",
) {
  const targetIndex = args.indexOf("--target");
  if (targetIndex === -1 || args[targetIndex + 1] !== "local") {
    throw new Error("target-local-required");
  }
  let parsed;
  try {
    parsed = new URL(databaseUrl);
  } catch {
    throw new Error("local-database-url-invalid");
  }
  if (
    !["127.0.0.1", "::1"].includes(parsed.hostname) ||
    !localPorts.has(parsed.port) ||
    parsed.pathname !== "/postgres" ||
    decodeURIComponent(parsed.username) !== "postgres"
  ) {
    throw new Error("database-target-must-be-local-supabase");
  }
  return databaseUrl;
}

async function readInputs() {
  const schedulePath = path.join(sourceDirectory, "Sparta_Sosnova_Rozpis_ChatGPT.csv");
  const standingsPath = path.join(
    sourceDirectory,
    "SPARTA_SOSNOVA_Tabulka_souteze_2026-2027_AUDIT(1).xlsx",
  );
  const manifestPath = path.join(sourceDirectory, "standings_2026-2027.json");
  const rosterPath = path.join(sourceDirectory, "approved_roster_snapshot_players.csv");
  const partnersPath = path.join(sourceDirectory, "approved_partner_records.csv");

  const [scheduleBytes, standingsBytes, manifestBytes, rosterBytes, partnerBytes, ...assetBytes] =
    await Promise.all([
      readFile(schedulePath),
      readFile(standingsPath),
      readFile(manifestPath),
      readFile(rosterPath),
      readFile(partnersPath),
      ...Object.values(partnerAssetPaths).map((assetPath) =>
        readFile(path.join(directory, assetPath)),
      ),
    ]);
  const manifest = JSON.parse(manifestBytes.toString("utf8"));
  const rosterRows = parseCsv(rosterBytes.toString("utf8"));
  const partnerRows = parseCsv(partnerBytes.toString("utf8"));
  const partnerAssets = Object.entries(partnerAssetPaths).map(([slug], index) => ({
    slug,
    bytes: assetBytes[index],
  }));
  const validated = validateMaster02Data({
    scheduleText: scheduleBytes.toString("utf8"),
    scheduleBytes,
    standingsManifest: manifest,
    standingsBytes,
    rosterRows,
    rosterBytes,
    partnerRows,
    partnerBytes,
    partnerAssets,
  });
  return { validated, manifest };
}

function batchDefinitions(manifest) {
  return [
    {
      key: "master02-season-2026-27-schedule-v1",
      fileName: "Sparta_Sosnova_Rozpis_ChatGPT.csv",
      hash: SOURCE_HASHES.schedule,
      capturedAtLocal: null,
      timezone: null,
      provenance:
        "Owner-approved source CSV with 26 A-team fixtures and 13 results. Kickoff dates and times are interpreted as local club time in Europe/Prague because the schema stores timestamptz. No official match IDs were supplied; stable internal slugs and opponent row identities are used.",
    },
    {
      key: "master02-standings-2026-27-v1",
      fileName: manifest.sourceWorkbook,
      hash: SOURCE_HASHES.standings,
      capturedAtLocal: manifest.capturedAtLocal,
      timezone: manifest.sourceTimezone,
      provenance: manifest.provenance,
    },
    {
      key: "master02-roster-2026-27-v1",
      fileName: "approved_roster_snapshot_players.csv",
      hash: SOURCE_HASHES.roster,
      capturedAtLocal: null,
      timezone: null,
      provenance:
        "Owner-approved 36-player historical roster snapshot. The source package records the database snapshot date as 2026-08-31 but not a time or timezone. Player name/slug identities must match the existing approved club seed; jersey numbers and positions are imported from the snapshot.",
    },
    {
      key: "master02-partners-v1",
      fileName: "approved_partner_records.csv",
      hash: SOURCE_HASHES.partners,
      capturedAtLocal: null,
      timezone: null,
      provenance:
        "Owner-approved three partner records and three supplied SVG logos. Website URLs and external IDs are absent from this source and are not created by this import. Logo SHA-256 values are recorded in deliverables/MASTER_02_OWNER_DECISION.md.",
    },
  ];
}

async function ensureBatch(client, definition) {
  await client.query(
    `insert into public.data_import_batches (
       source_key, source_file_name, source_sha256, source_captured_at_local,
       source_timezone, provenance, review_status, independently_verified, live_synchronized
     )
     values ($1, $2, $3, $4::timestamp, $5, $6, 'owner_approved', false, false)
     on conflict (source_key) do nothing`,
    [
      definition.key,
      definition.fileName,
      definition.hash,
      definition.capturedAtLocal,
      definition.timezone,
      definition.provenance,
    ],
  );
  const { rows } = await client.query(
    `select id, source_file_name, source_sha256, source_captured_at_local,
            source_timezone, provenance, review_status,
            independently_verified, live_synchronized
     from public.data_import_batches where source_key = $1`,
    [definition.key],
  );
  const batch = rows[0];
  const captured = batch?.source_captured_at_local
    ? batch.source_captured_at_local.slice(0, 16)
    : null;
  if (
    !batch ||
    batch.source_file_name !== definition.fileName ||
    batch.source_sha256 !== definition.hash ||
    captured !== definition.capturedAtLocal ||
    batch.source_timezone !== definition.timezone ||
    batch.provenance !== definition.provenance ||
    batch.review_status !== "owner_approved" ||
    batch.independently_verified !== false ||
    batch.live_synchronized !== false
  ) {
    throw new Error("import-batch-conflict-" + definition.key);
  }
  return batch.id;
}

async function findEdition(client) {
  const { rows } = await client.query(
    `select ts.id as team_season_id, s.id as season_id, ce.id as competition_edition_id,
            ce.display_name, c.name as competition_name
     from public.team_seasons ts
     join public.teams t on t.id = ts.team_id
     join public.seasons s on s.id = ts.season_id
     join public.competition_team_entries cte on cte.team_season_id = ts.id
     join public.competition_editions ce on ce.id = cte.competition_edition_id
     join public.competitions c on c.id = ce.competition_id
     where t.slug = 'a-tym' and s.slug = '2026-27'
       and ts.is_active and ce.status = 'active'`,
  );
  if (rows.length !== 1) throw new Error("competition-edition-crosswalk-not-unique");
  return rows[0];
}

async function getOpponent(client, competitionEditionId, sourceName) {
  const normalizedSource = sourceName.trim().toLowerCase();
  const { rows: savedCrosswalkRows } = await client.query(
    `select opponent_id, team_season_id, match_method
     from public.standing_participant_crosswalk
     where competition_edition_id = $1 and normalized_source_name = $2`,
    [competitionEditionId, normalizedSource],
  );
  if (savedCrosswalkRows.length > 1) throw new Error("opponent-crosswalk-not-unique");
  if (savedCrosswalkRows.length === 1) {
    const saved = savedCrosswalkRows[0];
    if (
      saved.team_season_id !== null ||
      !saved.opponent_id ||
      saved.match_method === "ambiguous" ||
      saved.match_method === "unresolved"
    ) {
      throw new Error("opponent-crosswalk-unresolved-" + normalizedSource);
    }
    const { rows } = await client.query("select id from public.opponents where id = $1", [
      saved.opponent_id,
    ]);
    if (rows.length !== 1) throw new Error("opponent-crosswalk-target-missing-" + normalizedSource);
    return rows[0].id;
  }
  const aliasTarget = explicitOpponentAliases.get(normalizedSource);
  const targetNormalized = aliasTarget ?? normalizedSource;
  let { rows } = await client.query(
    "select id, name, normalized_name from public.opponents where normalized_name = $1",
    [targetNormalized],
  );
  let method;
  let decisionNote;
  if (rows.length > 1) throw new Error("opponent-crosswalk-not-unique");
  if (rows.length === 1) {
    method = aliasTarget ? "unique_alias" : "exact";
    decisionNote = aliasTarget
      ? `Unique owner-approved source-name alias to existing internal name "${rows[0].name}"; no external identifier is inferred.`
      : "Exact normalized source-name match to the existing internal opponent.";
  } else {
    await client.query(
      `insert into public.opponents (name, normalized_name, status)
       values ($1, $2, 'active')
       on conflict (normalized_name) do nothing`,
      [sourceName, normalizedSource],
    );
    ({ rows } = await client.query(
      "select id, name, normalized_name from public.opponents where normalized_name = $1",
      [normalizedSource],
    ));
    if (rows.length !== 1) throw new Error("internal-opponent-identity-failed");
    method = "internal_created";
    decisionNote =
      "No exact catalog match. Created an internal opponent from the source display name; no external identifier is inferred.";
  }
  await client.query(
    `insert into public.standing_participant_crosswalk (
       competition_edition_id, source_name, normalized_source_name,
       team_season_id, opponent_id, match_method, decision_note
     )
     values ($1, $2, $3, null, $4, $5, $6)
     on conflict (competition_edition_id, normalized_source_name) do nothing`,
    [competitionEditionId, sourceName, normalizedSource, rows[0].id, method, decisionNote],
  );
  const { rows: savedRows } = await client.query(
    `select opponent_id, team_season_id, match_method
     from public.standing_participant_crosswalk
     where competition_edition_id = $1 and normalized_source_name = $2`,
    [competitionEditionId, normalizedSource],
  );
  if (
    savedRows.length !== 1 ||
    savedRows[0].opponent_id !== rows[0].id ||
    savedRows[0].team_season_id !== null ||
    savedRows[0].match_method !== method
  ) {
    throw new Error("opponent-crosswalk-conflict-" + normalizedSource);
  }
  return rows[0].id;
}

async function saveTeamCrosswalk(client, editionId, sourceName, teamSeasonId) {
  const normalizedSource = sourceName.trim().toLowerCase();
  const note =
    'Unique owner-approved club alias to the only active "a-tym" team-season in 2026/27; no external team ID is inferred.';
  await client.query(
    `insert into public.standing_participant_crosswalk (
       competition_edition_id, source_name, normalized_source_name,
       team_season_id, opponent_id, match_method, decision_note
     )
     values ($1, $2, $3, $4, null, 'unique_alias', $5)
     on conflict (competition_edition_id, normalized_source_name) do nothing`,
    [editionId, sourceName, normalizedSource, teamSeasonId, note],
  );
  const { rows } = await client.query(
    `select team_season_id, opponent_id, match_method
     from public.standing_participant_crosswalk
     where competition_edition_id = $1 and normalized_source_name = $2`,
    [editionId, normalizedSource],
  );
  if (
    rows.length !== 1 ||
    rows[0].team_season_id !== teamSeasonId ||
    rows[0].opponent_id !== null ||
    rows[0].match_method !== "unique_alias"
  ) {
    throw new Error("team-crosswalk-conflict-" + normalizedSource);
  }
}

async function importStandings(client, edition, manifest, batchId) {
  const snapshotInsert = await client.query(
    `insert into public.standing_snapshots (competition_edition_id, import_batch_id, contract_version)
     values ($1, $2, 1)
     on conflict (competition_edition_id, import_batch_id, contract_version) do nothing
     returning id`,
    [edition.competition_edition_id, batchId],
  );
  const snapshotId =
    snapshotInsert.rows[0]?.id ??
    (
      await client.query(
        `select id from public.standing_snapshots
         where competition_edition_id = $1 and import_batch_id = $2 and contract_version = 1`,
        [edition.competition_edition_id, batchId],
      )
    ).rows[0]?.id;
  if (!snapshotId) throw new Error("standing-snapshot-create-failed");

  const mappedRows = [];
  for (const row of manifest.rows) {
    let teamSeasonId = null;
    let opponentId = null;
    if (row.team === "Sparta Sosnová") {
      teamSeasonId = edition.team_season_id;
      await saveTeamCrosswalk(client, edition.competition_edition_id, row.team, teamSeasonId);
    } else {
      opponentId = await getOpponent(client, edition.competition_edition_id, row.team);
    }
    mappedRows.push({
      snapshot_id: snapshotId,
      competition_edition_id: edition.competition_edition_id,
      team_season_id: teamSeasonId,
      opponent_id: opponentId,
      position: row.position,
      played: row.played,
      won: row.won,
      drawn: row.drawn,
      lost: row.lost,
      goals_for: row.goalsFor,
      goals_against: row.goalsAgainst,
      points: row.points,
      is_public: true,
    });
  }

  const { rows: existing } = await client.query(
    `select snapshot_id, competition_edition_id, team_season_id, opponent_id,
            position, played, won, drawn, lost, goals_for, goals_against, points, is_public
     from public.standing_entries where snapshot_id = $1 order by position`,
    [snapshotId],
  );
  if (existing.length && existing.length !== mappedRows.length) {
    throw new Error("standing-snapshot-partial-existing-rows");
  }
  if (existing.length) {
    for (const [index, expected] of mappedRows.entries()) {
      const current = existing[index];
      const keys = Object.keys(expected);
      if (keys.some((key) => String(current[key]) !== String(expected[key]))) {
        throw new Error("standing-snapshot-existing-content-conflict");
      }
    }
  } else {
    for (const row of mappedRows) {
      await client.query(
        `insert into public.standing_entries (
           snapshot_id, competition_edition_id, team_season_id, opponent_id,
           position, played, won, drawn, lost, goals_for, goals_against, points, is_public
         ) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)`,
        [
          row.snapshot_id,
          row.competition_edition_id,
          row.team_season_id,
          row.opponent_id,
          row.position,
          row.played,
          row.won,
          row.drawn,
          row.lost,
          row.goals_for,
          row.goals_against,
          row.points,
          row.is_public,
        ],
      );
    }
  }
  await client.query(
    `update public.standing_snapshots
     set is_published = false
     where competition_edition_id = $1 and is_published and id <> $2`,
    [edition.competition_edition_id, snapshotId],
  );
  await client.query(
    "update public.standing_snapshots set is_published = true where id = $1 and not is_published",
    [snapshotId],
  );
  return mappedRows.length;
}

function sourceMatchSlug(round) {
  return "2026-27-kolo-" + round;
}

function equalNullable(left, right) {
  return (left ?? null) === (right ?? null);
}

async function importMatches(client, edition, matches, batchId) {
  const venueResult = await client.query(
    "select id from public.venues where slug = 'hriste-sparta-sosnova' and status = 'active'",
  );
  const homeGroundId = venueResult.rows[0]?.id ?? null;
  for (const match of matches) {
    const homeIsClub = match.home === "Sparta Sosnová";
    const awayIsClub = match.away === "Sparta Sosnová";
    if (homeIsClub === awayIsClub) throw new Error("match-club-side-crosswalk-invalid");
    const opponentName = homeIsClub ? match.away : match.home;
    const opponentId = await getOpponent(client, edition.competition_edition_id, opponentName);
    const status = match.homeScore === null ? "scheduled" : "played";
    const { rows: kickoffRows } = await client.query(
      "select (($1::date + $2::time) at time zone 'Europe/Prague') as kickoff_at",
      [match.date, match.time],
    );
    const kickoffAt = kickoffRows[0].kickoff_at;
    const slug = sourceMatchSlug(match.round);
    const { rows: existingRows } = await client.query(
      `select id, team_season_id, opponent_id, competition_edition_id, venue_id, kickoff_at,
              club_side, status, home_score, away_score, is_public, import_batch_id
       from public.matches where slug = $1`,
      [slug],
    );
    if (existingRows.length > 1) throw new Error("match-internal-slug-conflict");
    const values = {
      team_season_id: edition.team_season_id,
      opponent_id: opponentId,
      competition_edition_id: edition.competition_edition_id,
      venue_id: homeIsClub ? homeGroundId : null,
      kickoff_at: kickoffAt,
      club_side: homeIsClub ? "home" : "away",
      status,
      home_score: match.homeScore,
      away_score: match.awayScore,
      is_public: true,
    };
    if (existingRows.length) {
      const current = existingRows[0];
      const fieldsMatch =
        current.team_season_id === values.team_season_id &&
        current.opponent_id === values.opponent_id &&
        current.competition_edition_id === values.competition_edition_id &&
        current.venue_id === values.venue_id &&
        new Date(current.kickoff_at).getTime() === new Date(values.kickoff_at).getTime() &&
        current.club_side === values.club_side &&
        current.status === values.status &&
        equalNullable(current.home_score, values.home_score) &&
        equalNullable(current.away_score, values.away_score) &&
        current.is_public === values.is_public;
      if (!fieldsMatch) throw new Error("match-existing-content-conflict-" + slug);
      if (current.import_batch_id !== batchId) {
        if (current.import_batch_id !== null)
          throw new Error("match-owned-by-another-import-" + slug);
        await client.query("update public.matches set import_batch_id = $1 where id = $2", [
          batchId,
          current.id,
        ]);
      }
      continue;
    }
    await client.query(
      `insert into public.matches (
         slug, team_season_id, opponent_id, competition_edition_id, venue_id,
         kickoff_at, club_side, status, home_score, away_score, is_public, import_batch_id
       ) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,true,$11)`,
      [
        slug,
        values.team_season_id,
        values.opponent_id,
        values.competition_edition_id,
        values.venue_id,
        values.kickoff_at,
        values.club_side,
        values.status,
        values.home_score,
        values.away_score,
        batchId,
      ],
    );
  }
  return matches.length;
}

async function importRoster(client, edition, rosterRows, batchId) {
  for (const source of rosterRows) {
    const { rows: players } = await client.query(
      "select id, display_name from public.players where slug = $1",
      [source.slug],
    );
    if (players.length !== 1 || players[0].display_name !== source.display_name) {
      throw new Error("roster-player-identity-missing-" + source.slug);
    }
    await client.query(
      "update public.players set publication_status = 'published' where id = $1 and publication_status <> 'published'",
      [players[0].id],
    );
    await client.query(
      `insert into public.player_team_memberships (
         player_id, team_season_id, jersey_number, position, is_captain,
         display_order, starts_on, ends_on, status, import_batch_id
       ) values ($1,$2,$3,$4,$5,$6,null,null,'active',$7)
       on conflict (player_id, team_season_id) do update set
         jersey_number = excluded.jersey_number,
         position = excluded.position,
         is_captain = excluded.is_captain,
         display_order = excluded.display_order,
         starts_on = null,
         ends_on = null,
         status = excluded.status,
         import_batch_id = excluded.import_batch_id
       where (public.player_team_memberships.jersey_number,
              public.player_team_memberships.position,
              public.player_team_memberships.is_captain,
              public.player_team_memberships.display_order,
              public.player_team_memberships.starts_on,
              public.player_team_memberships.ends_on,
              public.player_team_memberships.status,
              public.player_team_memberships.import_batch_id)
         is distinct from
            (excluded.jersey_number, excluded.position, excluded.is_captain,
             excluded.display_order, excluded.starts_on, excluded.ends_on,
             excluded.status, excluded.import_batch_id)`,
      [
        players[0].id,
        edition.team_season_id,
        source.jersey_number === "" ? null : Number(source.jersey_number),
        source.position,
        source.is_captain === "true",
        Number(source.display_order),
        batchId,
      ],
    );
  }
  return rosterRows.length;
}

async function importPartners(client, partnerRows, batchId) {
  const { rows: officialTiers } = await client.query(
    "select id from public.partner_tiers where slug = 'oficialni-partner' and is_active",
  );
  const { rows: mainTiers } = await client.query(
    "select id from public.partner_tiers where slug = 'hlavni-partner' and is_active",
  );
  if (officialTiers.length !== 1 || mainTiers.length !== 1) {
    throw new Error("partner-tier-catalogue-invalid");
  }
  for (const source of partnerRows) {
    const { rows: current } = await client.query(
      "select id, name from public.partners where slug = $1",
      [source.slug],
    );
    if (current.length > 1 || (current.length === 1 && current[0].name !== source.name)) {
      throw new Error("partner-identity-conflict-" + source.slug);
    }
    if (current.length === 1) {
      await client.query(
        `update public.partners
         set is_active = true, display_order = $1, import_batch_id = $2
         where id = $3 and (is_active, display_order, import_batch_id)
           is distinct from (true, $1, $2)`,
        [Number(source.display_order), batchId, current[0].id],
      );
    } else {
      const tierId = source.slug === "avej-vending" ? mainTiers[0].id : officialTiers[0].id;
      await client.query(
        `insert into public.partners (
           name, slug, partner_tier_id, website_url, description,
           display_order, is_active, import_batch_id
         ) values ($1,$2,$3,null,null,$4,true,$5)`,
        [source.name, source.slug, tierId, Number(source.display_order), batchId],
      );
    }
  }
  return partnerRows.length;
}

async function main() {
  const databaseUrl = requireLocalTarget(process.argv.slice(2));
  const { validated, manifest } = await readInputs();
  const definitions = batchDefinitions(manifest);
  const client = new Client({ connectionString: databaseUrl });
  await client.connect();
  let transactionOpen = false;
  try {
    const { rows: identityRows } = await client.query(
      "select current_database() as database_name, current_user as role_name",
    );
    if (
      identityRows[0]?.database_name !== "postgres" ||
      identityRows[0]?.role_name !== "postgres"
    ) {
      throw new Error("database-identity-not-local-supabase");
    }
    await client.query("begin isolation level serializable");
    transactionOpen = true;

    const edition = await findEdition(client);
    const batchIds = new Map();
    for (const definition of definitions) {
      batchIds.set(definition.key, await ensureBatch(client, definition));
    }
    const standingsCount = await importStandings(
      client,
      edition,
      manifest,
      batchIds.get("master02-standings-2026-27-v1"),
    );
    const matchesCount = await importMatches(
      client,
      edition,
      validated.schedule,
      batchIds.get("master02-season-2026-27-schedule-v1"),
    );
    const rosterCount = await importRoster(
      client,
      edition,
      validated.roster,
      batchIds.get("master02-roster-2026-27-v1"),
    );
    const partnersCount = await importPartners(
      client,
      validated.partners,
      batchIds.get("master02-partners-v1"),
    );

    await client.query("commit");
    transactionOpen = false;
    process.stdout.write(
      JSON.stringify({
        status: "IMPORTED",
        target: "local",
        competitionEdition: edition.display_name,
        counts: {
          standings: standingsCount,
          matches: matchesCount,
          results: validated.counts.results,
          roster: rosterCount,
          partners: partnersCount,
        },
        sourceHashes: {
          schedule: SOURCE_HASHES.schedule,
          standings: SOURCE_HASHES.standings,
          roster: SOURCE_HASHES.roster,
          partners: SOURCE_HASHES.partners,
        },
        provenance: {
          standingsCapturedAtLocal: manifest.capturedAtLocal,
          standingsSourceTimezone: manifest.sourceTimezone,
          standingsIndependentlyVerified: false,
          standingsLiveSynchronized: false,
          importTime: "recorded by database in imported_at",
        },
      }) + "\n",
    );
  } catch (error) {
    if (transactionOpen) await client.query("rollback").catch(() => undefined);
    const reason =
      error instanceof Error && /^[a-z0-9-]+$/u.test(error.message)
        ? error.message
        : "database-import-failed";
    process.stderr.write(JSON.stringify({ status: "FAILED", reason }) + "\n");
    process.exitCode = 1;
  } finally {
    await client.end();
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    const reason =
      error instanceof Error && /^[a-z0-9-]+$/u.test(error.message)
        ? error.message
        : "import-preflight-failed";
    process.stderr.write(JSON.stringify({ status: "FAILED", reason }) + "\n");
    process.exitCode = 1;
  });
}
