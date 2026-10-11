import type { Batch, Snapshot } from "../../scripts/content-intake/schema.ts";

// Synthetic, offline-only data. Never use this fixture as a real club import.
export const intakeId = (n: number) =>
  `aaaaaaaa-aaaa-4aaa-8aaa-${n.toString(16).padStart(12, "0")}`;
export function intakeFixture() {
  const time = "2026-10-10T10:00:00.000Z";
  const approval = (n: number) => ({
    id: intakeId(n),
    approval_ref: "synthetic-approval",
    approved_at: time,
  });
  const original = {
    id: intakeId(10),
    bucket_id: "club-originals" as const,
    object_path: "synthetic-photo/original.jpg",
    original_filename: "synthetic.jpg",
    mime_type: "image/jpeg" as const,
    size_bytes: 1000,
    width: 800,
    height: 600,
    alt_text: "Syntetický obrázek",
    source_note: null,
    uploaded_by: intakeId(1),
    status: "active" as const,
  };
  const batch: Batch = {
    schema_version: 1,
    batch_id: "synthetic-batch",
    target: "local-intake",
    prepared_at: time,
    records: {
      media_assets: [
        original,
        {
          ...original,
          id: intakeId(11),
          bucket_id: "club-public",
          object_path: "synthetic-photo/public.webp",
          mime_type: "image/webp",
          size_bytes: 500,
        },
      ],
      matches: [
        {
          id: intakeId(12),
          slug: "synthetic-match",
          team_season_id: intakeId(4),
          competition_edition_id: intakeId(5),
          opponent_id: intakeId(6),
          venue_id: intakeId(7),
          kickoff_at: "2026-10-11T14:00:00.000Z",
          club_side: "home",
          status: "scheduled",
          home_score: null,
          away_score: null,
          halftime_home_score: null,
          halftime_away_score: null,
          external_id: "synthetic-not-an-official-id",
          public_note: null,
          is_public: true,
        },
      ],
      articles: [
        {
          id: intakeId(13),
          slug: "synthetic-article",
          title: "Syntetický článek",
          excerpt: "Tento obsah slouží pouze automatizovanému testu.",
          body: {
            version: 1,
            blocks: [{ type: "paragraph", text: "Syntetický text pro test validace." }],
          },
          publication_status: "published",
          published_at: time,
          author_profile_id: intakeId(1),
          category_id: intakeId(8),
          cover_media_id: intakeId(11),
          team_id: intakeId(2),
          match_id: intakeId(12),
          meta_title: null,
          meta_description: null,
        },
      ],
      galleries: [
        {
          id: intakeId(14),
          slug: "synthetic-gallery",
          title: "Syntetická galerie",
          description: null,
          publication_status: "published",
          published_at: time,
          cover_media_id: intakeId(11),
          team_id: intakeId(2),
          match_id: intakeId(12),
        },
      ],
      gallery_media: [
        { gallery_id: intakeId(14), media_id: intakeId(11), display_order: 0, alt_text: null },
      ],
    },
    evidence: {
      matches: [
        {
          ...approval(12),
          source_url: "https://www.fotbal.cz/souteze/synthetic-test",
          verified_at: time,
        },
      ],
      articles: [approval(13)],
      galleries: [approval(14)],
      media_assets: [
        {
          ...approval(10),
          sha256: "a".repeat(64),
          rights_ref: "synthetic-rights",
          restrictions_reviewed: true,
          original_media_id: null,
          metadata_stripped: false,
        },
        {
          ...approval(11),
          sha256: "b".repeat(64),
          rights_ref: "synthetic-rights",
          restrictions_reviewed: true,
          original_media_id: intakeId(10),
          metadata_stripped: true,
        },
      ],
    },
  };
  const snapshot: Snapshot = {
    schema_version: 2,
    target: "local-intake",
    environment: "local",
    captured_at: time,
    export_ref: "synthetic-export",
    scope: "complete-admin-export",
    records: { media_assets: [], matches: [], articles: [], galleries: [], gallery_media: [] },
    catalogue: {
      profiles: [{ id: intakeId(1) }],
      teams: [{ id: intakeId(2), slug: "synthetic-team", status: "active" }],
      seasons: [
        {
          id: intakeId(3),
          slug: "synthetic-season",
          starts_on: "2026-07-01",
          ends_on: "2027-06-30",
          status: "active",
        },
      ],
      team_seasons: [
        { id: intakeId(4), team_id: intakeId(2), season_id: intakeId(3), is_active: true },
      ],
      competition_editions: [{ id: intakeId(5), season_id: intakeId(3), status: "active" }],
      competition_team_entries: [
        { id: intakeId(9), competition_edition_id: intakeId(5), team_season_id: intakeId(4) },
      ],
      opponents: [{ id: intakeId(6), name: "Syntetický soupeř", status: "active" }],
      venues: [{ id: intakeId(7), slug: "synthetic-venue", status: "active" }],
      article_categories: [{ id: intakeId(8), slug: "synthetic-category", is_active: true }],
    },
  };
  return { batch, snapshot, now: new Date(time) };
}
