"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import type {
  AdminMediaListQuery,
  AdminMediaRow,
  MediaReferenceSummary,
} from "@/data-access/admin-media";

import styles from "./media-library.module.css";

type ServerFormAction = (formData: FormData) => void | Promise<void>;

type MediaLibraryProps = Readonly<{
  assets: readonly AdminMediaRow[];
  query: AdminMediaListQuery;
  total: number;
  pageCount: number;
  references: MediaReferenceSummary;
  updateAction: ServerFormAction;
  archiveAction: ServerFormAction;
  listError?: string | null;
  feedback?: Readonly<{ kind: "error" | "success"; message: string }> | null;
}>;

type UploadState =
  | Readonly<{ kind: "idle" }>
  | Readonly<{ kind: "uploading" }>
  | Readonly<{ kind: "success"; message: string }>
  | Readonly<{ kind: "error"; message: string }>;

type UploadResponse =
  | Readonly<{ status: "ready"; asset: Readonly<{ id: string }> }>
  | Readonly<{ status: "error"; message: string }>;

const usageTargets = [
  { value: "homepage_hero_desktop", label: "Hero úvodní stránky · desktop" },
  { value: "homepage_hero_mobile", label: "Hero úvodní stránky · mobil" },
  { value: "player_photo", label: "Fotografie hráče" },
  { value: "partner_logo", label: "Logo partnera" },
] as const;

export function MediaLibrary({
  assets,
  query,
  total,
  pageCount,
  references,
  updateAction,
  archiveAction,
  listError = null,
  feedback = null,
}: MediaLibraryProps) {
  const router = useRouter();
  const [uploadState, setUploadState] = useState<UploadState>({ kind: "idle" });

  async function uploadMedia(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setUploadState({ kind: "uploading" });

    try {
      const response = await fetch("/api/admin/media/upload", {
        method: "POST",
        cache: "no-store",
        credentials: "same-origin",
        body: new FormData(form),
      });
      const payload = (await response.json().catch(() => null)) as UploadResponse | null;

      if (!response.ok || payload?.status !== "ready") {
        setUploadState({
          kind: "error",
          message:
            payload?.status === "error"
              ? payload.message
              : "Soubor se nepodařilo bezpečně uložit. Zkontrolujte vstupy a zkuste to znovu.",
        });
        return;
      }

      form.reset();
      setUploadState({ kind: "success", message: "Médium bylo uloženo do knihovny." });
      router.refresh();
    } catch {
      setUploadState({
        kind: "error",
        message: "Připojení se přerušilo. Ověřte seznam médií před opakováním uploadu.",
      });
    }
  }

  return (
    <div className={styles.mediaStack}>
      <section aria-labelledby="media-upload-title" className={styles.panel}>
        <div className={styles.sectionHeading}>
          <div>
            <p className={styles.eyebrow}>Soukromé úložiště</p>
            <h2 id="media-upload-title">Nahrát hotový obrázek</h2>
          </div>
          <span className={styles.limitBadge}>JPEG, PNG, WebP nebo AVIF · max. 25 MB</span>
        </div>
        <p className={styles.helpText}>
          Zvolte konkrétní použití. Server ověří skutečný formát a rozměry, uloží originál soukromě
          a vytvoří samostatnou optimalizovanou variantu WebP. Knihovna zatím sama nic nezveřejňuje.
        </p>

        <form className={styles.uploadForm} onSubmit={uploadMedia}>
          <div className={styles.formGrid}>
            <label className={styles.field}>
              Cíl obrázku
              <select name="target" required defaultValue="homepage_hero_desktop">
                {usageTargets.map((target) => (
                  <option key={target.value} value={target.value}>
                    {target.label}
                  </option>
                ))}
              </select>
            </label>
            <label className={styles.field}>
              Soubor
              <input
                accept="image/avif,image/jpeg,image/png,image/webp"
                name="file"
                required
                type="file"
              />
            </label>
            <label className={styles.field}>
              Alternativní text
              <input
                autoComplete="off"
                maxLength={300}
                minLength={3}
                name="altText"
                placeholder="Stručný popis obsahu fotografie"
                required
              />
            </label>
            <label className={styles.field}>
              Zdroj nebo provenience
              <input
                autoComplete="off"
                maxLength={500}
                name="sourceNote"
                placeholder="Například autor, původ nebo odkaz na schválení"
              />
            </label>
            <label className={styles.field}>
              Držitel práv
              <input autoComplete="organization" maxLength={180} name="rightsHolder" />
            </label>
          </div>

          <label className={styles.confirmation}>
            <input name="rightsConfirmed" type="checkbox" value="true" />
            <span>
              Potvrzuji oprávnění k použití tohoto média. Bez potvrzení zůstane stav práv
              <strong> Neověřeno</strong> a soubor nebude veřejně dostupný.
            </span>
          </label>

          <div className={styles.submitRow}>
            <button className={styles.primaryButton} disabled={uploadState.kind === "uploading"}>
              {uploadState.kind === "uploading" ? "Ověřuji a ukládám…" : "Nahrát do knihovny"}
            </button>
            <p className={styles.submitHint}>
              U hero variant se kontroluje poměr 16:7 / 4:5 a minimální rozměr cílového layoutu.
            </p>
          </div>
          <p
            aria-live="polite"
            className={
              uploadState.kind === "error"
                ? styles.uploadError
                : uploadState.kind === "success"
                  ? styles.uploadSuccess
                  : styles.visuallyHidden
            }
            role={uploadState.kind === "error" ? "alert" : undefined}
          >
            {uploadState.kind === "error" || uploadState.kind === "success"
              ? uploadState.message
              : ""}
          </p>
        </form>
      </section>

      <section aria-labelledby="media-assets-title" className={styles.panel}>
        <div className={styles.sectionHeading}>
          <div>
            <p className={styles.eyebrow}>Evidence souborů</p>
            <h2 id="media-assets-title">Knihovna médií</h2>
          </div>
          <span className={styles.resultCount}>{total} médií</span>
        </div>

        {feedback ? (
          <p
            className={feedback.kind === "error" ? styles.feedbackError : styles.feedbackSuccess}
            role={feedback.kind === "error" ? "alert" : "status"}
          >
            {feedback.message}
          </p>
        ) : null}

        <form action="/admin/media" className={styles.filterToolbar} method="get">
          <label className={styles.filterField}>
            Hledat soubor
            <input autoComplete="off" defaultValue={query.q} maxLength={100} name="q" />
          </label>
          <label className={styles.filterField}>
            Použití
            <select defaultValue={query.target} name="target">
              <option value="all">Všechna použití</option>
              {usageTargets.map((target) => (
                <option key={target.value} value={target.value}>
                  {target.label}
                </option>
              ))}
            </select>
          </label>
          <label className={styles.filterField}>
            Stav
            <select defaultValue={query.status} name="status">
              <option value="all">Všechny stavy</option>
              <option value="active">Aktivní</option>
              <option value="archived">Archivováno</option>
            </select>
          </label>
          <button className={styles.secondaryButton} type="submit">
            Použít filtry
          </button>
          <Link className={styles.resetLink} href="/admin/media">
            Zrušit filtry
          </Link>
        </form>

        {listError ? (
          <p className={styles.feedbackError} role="alert">
            Seznam médií nebo kontrolu jejich vazeb se nepodařilo načíst. Archivace zůstává vypnutá.
          </p>
        ) : null}

        {!listError && assets.length === 0 ? (
          <p className={styles.emptyState}>
            {total === 0
              ? "Zatím zde nejsou žádná média odpovídající zvoleným filtrům."
              : "Na této straně nejsou žádné soubory."}
          </p>
        ) : (
          <div className={styles.assetGrid}>
            {assets.map((asset) => {
              const referenceLabels = references.labelsByMediaId[asset.id] ?? [];
              const referenceKnown = references.known;
              const isInUse = referenceLabels.length > 0;
              const canArchive = asset.status === "active" && referenceKnown && !isInUse;

              return (
                <article className={styles.assetCard} key={asset.id}>
                  <div className={styles.previewFrame}>
                    <Image
                      alt={asset.alt_text || `Náhled souboru ${asset.original_filename}`}
                      className={styles.previewImage}
                      height={asset.height ?? 480}
                      src={`/api/admin/media/preview/${encodeURIComponent(asset.id)}`}
                      unoptimized
                      width={asset.width ?? 640}
                    />
                  </div>
                  <div className={styles.assetBody}>
                    <div className={styles.assetTitleRow}>
                      <h3 title={asset.original_filename}>{asset.original_filename}</h3>
                      <span
                        className={`${styles.statusBadge} ${asset.status === "archived" ? styles.statusArchived : styles.statusActive}`}
                      >
                        {asset.status === "archived" ? "Archivováno" : "Aktivní"}
                      </span>
                    </div>
                    <p className={styles.assetMeta}>
                      {targetLabel(asset.usage_target)} · {asset.width ?? "?"} ×{" "}
                      {asset.height ?? "?"} px · {formatBytes(asset.size_bytes)}
                    </p>
                    <p className={styles.rightsLine}>
                      Práva: <strong>{rightsLabel(asset.rights_status)}</strong>
                    </p>

                    <details className={styles.details}>
                      <summary>Metadata a oprávnění</summary>
                      <form action={updateAction} className={styles.editForm}>
                        <input name="mediaId" type="hidden" value={asset.id} />
                        <label className={styles.field}>
                          Alternativní text
                          <input
                            autoComplete="off"
                            defaultValue={asset.alt_text ?? ""}
                            maxLength={300}
                            minLength={1}
                            name="altText"
                            required
                          />
                        </label>
                        <label className={styles.field}>
                          Provenience / zdroj
                          <textarea
                            defaultValue={asset.source_note ?? ""}
                            maxLength={500}
                            name="sourceNote"
                            rows={3}
                          />
                        </label>
                        <label className={styles.field}>
                          Držitel práv
                          <input
                            autoComplete="organization"
                            defaultValue={asset.rights_holder ?? ""}
                            maxLength={180}
                            name="rightsHolder"
                          />
                        </label>
                        <label className={styles.field}>
                          Stav práv
                          <select defaultValue={asset.rights_status} name="rightsStatus" required>
                            <option value="unknown">Neověřeno</option>
                            <option value="approved">Schváleno</option>
                            <option value="rejected">Zamítnuto</option>
                          </select>
                        </label>
                        <label className={styles.confirmation}>
                          <input name="rightsConfirmed" type="checkbox" value="yes" />
                          <span>
                            Potvrzuji, že máme doložené oprávnění k použití. Schválení vyžaduje také
                            vyplněného držitele práv a zdroj.
                          </span>
                        </label>
                        <button className={styles.secondaryButton} type="submit">
                          Uložit metadata
                        </button>
                      </form>
                    </details>

                    <div className={styles.usageSummary}>
                      <span className={styles.usageTitle}>Vazby na použití</span>
                      {!referenceKnown ? (
                        <p className={styles.usageUnknown}>
                          Vazby se nepodařilo ověřit. Archivace zůstává vypnutá.
                        </p>
                      ) : isInUse ? (
                        <ul>
                          {referenceLabels.map((label) => (
                            <li key={label}>{label}</li>
                          ))}
                        </ul>
                      ) : (
                        <p>Bez známé vazby</p>
                      )}
                    </div>

                    {asset.status === "active" ? (
                      <form action={archiveAction} className={styles.archiveForm}>
                        <input name="mediaId" type="hidden" value={asset.id} />
                        <label className={styles.confirmation}>
                          <input
                            disabled={!canArchive}
                            name="confirmArchive"
                            required
                            type="checkbox"
                            value="yes"
                          />
                          <span>Potvrzuji archivaci nepoužívaného média.</span>
                        </label>
                        <button className={styles.archiveButton} disabled={!canArchive}>
                          Archivovat médium
                        </button>
                      </form>
                    ) : null}

                    <p className={styles.assetFootnote}>
                      Nahráno {formatDate(asset.created_at)} · ID {asset.id}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        )}
        <MediaPagination page={query.page} pageCount={pageCount} query={query} total={total} />
      </section>
    </div>
  );
}

function MediaPagination({
  page,
  pageCount,
  query,
  total,
}: Readonly<{
  page: number;
  pageCount: number;
  query: AdminMediaListQuery;
  total: number;
}>) {
  if (total === 0) return null;

  return (
    <nav aria-label="Stránkování médií" className={styles.pagination}>
      {page > 1 ? (
        <Link href={mediaPageHref(query, page - 1)}>Předchozí</Link>
      ) : (
        <span aria-disabled="true">Předchozí</span>
      )}
      <span aria-live="polite">
        Strana {page} z {pageCount} · {total} médií
      </span>
      {page < pageCount ? (
        <Link href={mediaPageHref(query, page + 1)}>Další</Link>
      ) : (
        <span aria-disabled="true">Další</span>
      )}
    </nav>
  );
}

function mediaPageHref(query: AdminMediaListQuery, page: number) {
  const params = new URLSearchParams();
  if (query.q) params.set("q", query.q);
  if (query.status !== "all") params.set("status", query.status);
  if (query.target !== "all") params.set("target", query.target);
  params.set("page", String(page));
  return `/admin/media?${params.toString()}`;
}

function targetLabel(target: AdminMediaRow["usage_target"]) {
  switch (target) {
    case "homepage_hero_desktop":
      return "Hero · desktop";
    case "homepage_hero_mobile":
      return "Hero · mobil";
    case "player_photo":
      return "Fotografie hráče";
    case "partner_logo":
      return "Logo partnera";
    default:
      return "Bez určeného cíle";
  }
}

function rightsLabel(status: AdminMediaRow["rights_status"]) {
  switch (status) {
    case "approved":
      return "Schváleno";
    case "rejected":
      return "Zamítnuto";
    default:
      return "Neověřeno";
  }
}

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024)
    return `${(bytes / 1024).toLocaleString("cs-CZ", { maximumFractionDigits: 1 })} kB`;
  return `${(bytes / (1024 * 1024)).toLocaleString("cs-CZ", { maximumFractionDigits: 1 })} MB`;
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("cs-CZ", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Europe/Prague",
  }).format(new Date(value));
}
