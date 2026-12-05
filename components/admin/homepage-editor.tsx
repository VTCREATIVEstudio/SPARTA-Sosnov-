"use client";

import { useActionState, useEffect, useRef, useState, type FormEvent } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";

import styles from "./homepage-editor.module.css";

export type HomepageActionState = Readonly<{
  status: "idle" | "success" | "error";
  message?: string;
  revision?: string;
  fieldErrors?: Readonly<Record<string, string>>;
}>;

export type HomepageFormAction = (
  previousState: HomepageActionState,
  formData: FormData,
) => Promise<HomepageActionState>;

export type HomepageCopy = Readonly<{
  eyebrow: string;
  title: string;
  lead: string;
  ctaLabel: string;
  ctaHref: "/klub" | "/zapasy" | "/kontakt" | "/tym/a-tym";
}>;

export type HomepageMedia = Readonly<{
  id: string;
  previewUrl: string;
  altText: string;
  width: number | null;
  height: number | null;
  mimeType: string | null;
  rightsStatus: "approved" | "pending" | "rejected" | "unknown";
  rightsHolder: string | null;
  sourceNote: string | null;
}>;

export type HomepageVersion = Readonly<{
  id: string;
  versionNumber: number;
  status: "draft" | "published" | "archived";
  createdAt: string;
  publishedAt?: string | null;
  copy: HomepageCopy;
  desktopMedia: HomepageMedia | null;
  mobileMedia: HomepageMedia | null;
}>;

export type HomepageAdminState =
  | Readonly<{
      status: "ready";
      fallbackCopy: HomepageCopy;
      fallbackDesktopUrl: string;
      published: HomepageVersion | null;
      draft: HomepageVersion | null;
      history: readonly HomepageVersion[];
    }>
  | Readonly<{
      status: "error";
      message: string;
    }>;

type Props = Readonly<{
  state: HomepageAdminState;
  saveAction: HomepageFormAction;
  publishAction: HomepageFormAction;
  restoreAction: HomepageFormAction;
}>;

type UploadTarget = "homepage_hero_desktop" | "homepage_hero_mobile";
type UploadTargetLabel = "desktop" | "mobile";
type UploadResponse =
  | Readonly<{ status: "ready"; asset: HomepageMedia }>
  | Readonly<{ status: "error"; message: string; fieldErrors?: Readonly<Record<string, string>> }>;

type EditorValues = Readonly<{
  copy: HomepageCopy;
  desktopMedia: HomepageMedia | null;
  mobileMedia: HomepageMedia | null;
}>;

const initialActionState: HomepageActionState = { status: "idle" };
const maxUploadBytes = 25 * 1024 * 1024;
const allowedMimeTypes = new Set(["image/jpeg", "image/png", "image/webp"]);

function currentValues(state: Extract<HomepageAdminState, { status: "ready" }>): EditorValues {
  const source = state.draft ?? state.published;
  return {
    copy: source?.copy ?? state.fallbackCopy,
    desktopMedia: source?.desktopMedia ?? null,
    mobileMedia: source?.mobileMedia ?? null,
  };
}

function valueSignature(values: EditorValues) {
  return JSON.stringify({
    copy: values.copy,
    desktopMediaId: values.desktopMedia?.id ?? "",
    mobileMediaId: values.mobileMedia?.id ?? "",
  });
}

function formatDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Čas není k dispozici";
  return new Intl.DateTimeFormat("cs-CZ", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Europe/Prague",
  }).format(date);
}

function statusLabel(status: HomepageVersion["status"]) {
  switch (status) {
    case "draft":
      return "Koncept";
    case "published":
      return "Publikováno";
    case "archived":
      return "Archivováno";
  }
}

function rightsLabel(status: HomepageMedia["rightsStatus"]) {
  switch (status) {
    case "approved":
      return "Práva potvrzena";
    case "pending":
      return "Čeká na potvrzení práv";
    case "rejected":
      return "Práva odmítnuta";
    case "unknown":
      return "Práva neověřena";
  }
}

function mediaCanPublish(media: HomepageMedia | null) {
  return !media || media.rightsStatus === "approved";
}

function mediaPreviewSource(media: HomepageMedia) {
  return "/api/admin/media/preview/" + encodeURIComponent(media.id);
}

function safePreviewSource(version: HomepageVersion | null, variant: UploadTargetLabel) {
  if (!version) return "/";
  const versionId = encodeURIComponent(version.id);
  return "/admin/homepage/preview?versionId=" + versionId + "&variant=" + variant;
}

function useRefreshAfterSuccess(actionState: HomepageActionState) {
  const router = useRouter();
  const refreshedRevision = useRef<string | null>(null);

  useEffect(() => {
    if (
      actionState.status === "success" &&
      actionState.revision &&
      refreshedRevision.current !== actionState.revision
    ) {
      refreshedRevision.current = actionState.revision;
      router.refresh();
    }
  }, [actionState, router]);
}

function ActionMessage({ state }: Readonly<{ state: HomepageActionState }>) {
  if (state.status === "idle" || !state.message) return null;
  return (
    <p
      className={state.status === "error" ? styles.errorMessage : styles.successMessage}
      role={state.status === "error" ? "alert" : "status"}
    >
      {state.message}
    </p>
  );
}

function UploadPanel({
  target,
  media,
  fallbackDesktopUrl,
  onUploaded,
}: Readonly<{
  target: UploadTarget;
  media: HomepageMedia | null;
  fallbackDesktopUrl: string;
  onUploaded: (target: UploadTarget, asset: HomepageMedia) => void;
}>) {
  const [rightsConfirmed, setRightsConfirmed] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [message, setMessage] = useState("");
  const [messageIsError, setMessageIsError] = useState(false);
  const [rightsHolder, setRightsHolder] = useState("");
  const [sourceNote, setSourceNote] = useState("");
  const [altText, setAltText] = useState("");
  const title = target === "homepage_hero_desktop" ? "Desktop" : "Mobil";
  const idPrefix = target === "homepage_hero_desktop" ? "desktop" : "mobile";
  const rightsHolderId = idPrefix + "-rights-holder";
  const sourceNoteId = idPrefix + "-source-note";
  const altTextId = idPrefix + "-alt-text";
  const fileId = idPrefix + "-hero-file";

  async function submitUpload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setMessageIsError(false);
    const form = event.currentTarget;
    const formData = new FormData(form);
    const file = formData.get("file");

    if (!(file instanceof File) || file.size === 0) {
      setMessage("Vyberte jeden obrázek.");
      setMessageIsError(true);
      return;
    }
    if (!allowedMimeTypes.has(file.type)) {
      setMessage("Povolené jsou obrázky JPEG, PNG nebo WebP.");
      setMessageIsError(true);
      return;
    }
    if (file.size > maxUploadBytes) {
      setMessage("Soubor je větší než 25 MB.");
      setMessageIsError(true);
      return;
    }

    formData.set("target", target);
    formData.set("rightsConfirmed", rightsConfirmed ? "true" : "false");
    setIsUploading(true);
    try {
      const response = await fetch("/api/admin/media/upload", {
        method: "POST",
        body: formData,
        cache: "no-store",
        credentials: "same-origin",
      });
      const payload = (await response.json().catch(() => null)) as UploadResponse | null;
      if (!response.ok || payload?.status !== "ready") {
        const errorMessage =
          payload?.status === "error"
            ? payload.message
            : "Nahrání média se nepodařilo. Zkontrolujte soubor a zkuste to znovu.";
        setMessage(errorMessage);
        setMessageIsError(true);
        return;
      }

      onUploaded(target, payload.asset);
      setMessage(
        payload.asset.rightsStatus === "approved"
          ? "Médium bylo nahráno a připojeno k formuláři. Uložte koncept, aby se změna zaznamenala."
          : "Médium bylo nahráno do neveřejného prostoru. Před publikací musí být potvrzena práva.",
      );
      setMessageIsError(false);
      form.reset();
      setRightsConfirmed(false);
      setRightsHolder("");
      setSourceNote("");
      setAltText("");
    } catch {
      setMessage("Nahrání média se nepodařilo. Zkontrolujte připojení a zkuste to znovu.");
      setMessageIsError(true);
    } finally {
      setIsUploading(false);
    }
  }

  return (
    <section aria-labelledby={idPrefix + "-upload-title"} className={styles.uploadPanel}>
      <div className={styles.panelHeading}>
        <div>
          <p className={styles.eyebrow}>Cíl uploadu</p>
          <h3 id={idPrefix + "-upload-title"}>{title} hero</h3>
        </div>
        <span className={styles.targetBadge}>
          {target === "homepage_hero_desktop" ? "homepage_hero_desktop" : "homepage_hero_mobile"}
        </span>
      </div>
      <p className={styles.helpText}>
        Nahrání je oddělené pro každou variantu. Mobilní obrázek je volitelný a při jeho vynechání
        se použije desktopová varianta.
      </p>
      <form className={styles.uploadForm} onSubmit={submitUpload}>
        <input name="target" type="hidden" value={target} />
        <div className={styles.field}>
          <label htmlFor={fileId}>Soubor JPEG, PNG nebo WebP</label>
          <input
            accept="image/jpeg,image/png,image/webp"
            id={fileId}
            name="file"
            required
            type="file"
          />
          <span className={styles.helpText}>
            Maximální velikost 25 MB. Server ověřuje bajty, MIME a rozměry.
          </span>
        </div>
        <div className={styles.field}>
          <label htmlFor={altTextId}>Alternativní text</label>
          <input
            autoComplete="off"
            id={altTextId}
            maxLength={240}
            name="altText"
            onChange={(event) => setAltText(event.currentTarget.value)}
            required
            value={altText}
          />
        </div>
        <div className={styles.field}>
          <label htmlFor={sourceNoteId}>Zdroj a provenience</label>
          <input
            autoComplete="off"
            id={sourceNoteId}
            maxLength={500}
            name="sourceNote"
            onChange={(event) => setSourceNote(event.currentTarget.value)}
            required
            value={sourceNote}
          />
        </div>
        <div className={styles.field}>
          <label htmlFor={rightsHolderId}>Držitel práv</label>
          <input
            autoComplete="off"
            id={rightsHolderId}
            maxLength={180}
            name="rightsHolder"
            onChange={(event) => setRightsHolder(event.currentTarget.value)}
            required={rightsConfirmed}
            value={rightsHolder}
          />
        </div>
        <label className={styles.checkboxField}>
          <input
            checked={rightsConfirmed}
            name="rightsConfirmed"
            onChange={(event) => setRightsConfirmed(event.currentTarget.checked)}
            type="checkbox"
            value="true"
          />
          <span>Potvrzuji, že klub má právo toto médium zveřejnit.</span>
        </label>
        <button className={styles.secondaryButton} disabled={isUploading} type="submit">
          {isUploading ? "Nahrávám…" : "Nahrát do konceptu"}
        </button>
        {message ? (
          <p
            className={messageIsError ? styles.errorMessage : styles.successMessage}
            role={messageIsError ? "alert" : "status"}
          >
            {message}
          </p>
        ) : null}
      </form>
      <MediaSummary
        fallbackDesktopUrl={fallbackDesktopUrl}
        isMobile={target === "homepage_hero_mobile"}
        media={media}
      />
    </section>
  );
}

function MediaSummary({
  media,
  isMobile,
  fallbackDesktopUrl,
}: Readonly<{ media: HomepageMedia | null; isMobile: boolean; fallbackDesktopUrl: string }>) {
  if (!media) {
    return (
      <p className={styles.emptyState}>
        {isMobile
          ? "Mobilní obrázek není vybrán. Použije se desktopová varianta."
          : "Používá se stávající schválený obrázek " + fallbackDesktopUrl + "."}
      </p>
    );
  }

  const rightsAreApproved = media.rightsStatus === "approved";
  return (
    <div className={styles.mediaDetails}>
      <div className={styles.mediaThumbnail}>
        <Image
          alt={media.altText}
          fill
          sizes="(max-width: 48rem) 100vw, 40vw"
          src={mediaPreviewSource(media)}
          style={{ objectFit: "cover" }}
          unoptimized
        />
      </div>
      <dl className={styles.mediaSummary}>
        <div>
          <dt>Rozměry</dt>
          <dd>
            {media.width && media.height
              ? media.width + " × " + media.height + " px"
              : "Ověří server"}
          </dd>
        </div>
        <div>
          <dt>Práva</dt>
          <dd>{rightsLabel(media.rightsStatus)}</dd>
        </div>
        <div>
          <dt>Alternativní text</dt>
          <dd>{media.altText}</dd>
        </div>
        <div>
          <dt>Provenience</dt>
          <dd>{media.sourceNote || "Neuvedeno"}</dd>
        </div>
        <div>
          <dt>Držitel práv</dt>
          <dd>{media.rightsHolder || "Neuvedeno"}</dd>
        </div>
        <p className={rightsAreApproved ? styles.successMessage : styles.warningMessage}>
          {rightsAreApproved
            ? "Médium je ve stavu potřebném pro publikaci. Server provede závěrečné ověření."
            : "Neověřené médium zůstává neveřejné a nelze je publikovat ani obnovit."}
        </p>
      </dl>
    </div>
  );
}

function PreviewFrame({
  version,
  variant,
}: Readonly<{ version: HomepageVersion | null; variant: UploadTargetLabel }>) {
  const source = safePreviewSource(version, variant);
  const title = variant === "desktop" ? "Náhled desktopové homepage" : "Náhled mobilní homepage";
  return (
    <div className={variant === "mobile" ? styles.mobilePreviewFrame : styles.desktopPreviewFrame}>
      <iframe
        loading="lazy"
        referrerPolicy="same-origin"
        sandbox="allow-same-origin"
        src={source}
        title={title}
      />
    </div>
  );
}

function RestoreVersionForm({
  version,
  action,
}: Readonly<{ version: HomepageVersion; action: HomepageFormAction }>) {
  const [actionState, formAction, isPending] = useActionState(action, initialActionState);
  useRefreshAfterSuccess(actionState);
  const restorable =
    mediaCanPublish(version.desktopMedia) &&
    (!version.mobileMedia || mediaCanPublish(version.mobileMedia));

  return (
    <form action={formAction} className={styles.restoreForm}>
      <input name="versionId" type="hidden" value={version.id} />
      <label className={styles.checkboxField}>
        <input name="restoreConfirmed" required type="checkbox" value="yes" />
        <span>Potvrzuji návrat jako nový koncept.</span>
      </label>
      <button className={styles.secondaryButton} disabled={isPending || !restorable} type="submit">
        {isPending ? "Obnovuji…" : "Obnovit jako nový koncept"}
      </button>
      {!restorable ? (
        <p className={styles.warningMessage}>
          Tuto verzi nelze obnovit, protože její médium nemá potvrzená práva.
        </p>
      ) : null}
      <ActionMessage state={actionState} />
    </form>
  );
}

export function HomepageEditor(props: Props) {
  const router = useRouter();
  if (props.state.status === "error") {
    return (
      <section className={styles.errorPanel}>
        <h2>Obsah úvodní stránky není dostupný</h2>
        <p role="alert">{props.state.message}</p>
        <button className={styles.secondaryButton} onClick={() => router.refresh()} type="button">
          Zkusit načíst znovu
        </button>
      </section>
    );
  }

  const readyState = props.state;
  const initialValues = currentValues(readyState);
  const versionKey = [
    readyState.draft?.id ?? readyState.published?.id ?? "fallback",
    readyState.draft?.versionNumber ?? readyState.published?.versionNumber ?? "0",
    valueSignature(initialValues),
  ].join(":");

  return <HomepageEditorContent {...props} state={readyState} versionKey={versionKey} />;
}

function HomepageEditorContent({
  state,
  saveAction,
  publishAction,
  restoreAction,
  versionKey,
}: Props &
  Readonly<{ state: Extract<HomepageAdminState, { status: "ready" }>; versionKey: string }>) {
  const router = useRouter();
  const readyState = state;
  const initialValues = currentValues(readyState);
  const baseline = valueSignature(initialValues);
  // Keep the action state mounted so success is announced after router.refresh().
  // A changed server revision supplies fresh values without discarding that notice.
  const [localEditorState, setLocalEditorState] = useState(() => ({
    revision: versionKey,
    values: initialValues,
  }));
  const values = localEditorState.revision === versionKey ? localEditorState.values : initialValues;
  const [saveState, saveFormAction, isSaving] = useActionState(saveAction, initialActionState);
  const [publishState, publishFormAction, isPublishing] = useActionState(
    publishAction,
    initialActionState,
  );
  useRefreshAfterSuccess(saveState);
  useRefreshAfterSuccess(publishState);

  const dirty = valueSignature(values) !== baseline;

  const selectedDesktop = values.desktopMedia;
  const selectedMobile = values.mobileMedia;
  const draft = readyState.draft;
  const publishable = Boolean(
    draft &&
    !dirty &&
    mediaCanPublish(selectedDesktop) &&
    (!selectedMobile || mediaCanPublish(selectedMobile)),
  );
  const previewVersion = draft ?? readyState.published;
  const history = readyState.history.filter(
    (version) => version.id !== draft?.id && version.id !== readyState.published?.id,
  );

  function updateValues(update: (current: EditorValues) => EditorValues) {
    setLocalEditorState((current) => ({
      revision: versionKey,
      values: update(current.revision === versionKey ? current.values : initialValues),
    }));
  }

  function updateCopy<Key extends keyof HomepageCopy>(key: Key, value: HomepageCopy[Key]) {
    updateValues((current) => ({ ...current, copy: { ...current.copy, [key]: value } }));
  }

  function setUploadedMedia(target: UploadTarget, media: HomepageMedia) {
    updateValues((current) => ({
      ...current,
      desktopMedia: target === "homepage_hero_desktop" ? media : current.desktopMedia,
      mobileMedia: target === "homepage_hero_mobile" ? media : current.mobileMedia,
    }));
    router.refresh();
  }

  const copy = values.copy;
  const errorFor = (field: string) => saveState.fieldErrors?.[field];

  return (
    <div className={styles.editorStack}>
      <section aria-labelledby="homepage-state-title" className={styles.statePanel}>
        <div>
          <p className={styles.eyebrow}>Stav obsahu</p>
          <h2 id="homepage-state-title">Koncept a veřejná verze</h2>
          <p>
            Úpravy se nejprve uloží jako koncept. Zveřejnění provádí server atomicky a každá obnova
            vytváří novou verzi.
          </p>
        </div>
        <div className={styles.stateCards}>
          <div className={styles.stateCard}>
            <span>Veřejná verze</span>
            {readyState.published ? (
              <>
                <strong>{statusLabel(readyState.published.status)}</strong>
                <time dateTime={readyState.published.createdAt}>
                  {formatDate(readyState.published.createdAt)}
                </time>
              </>
            ) : (
              <strong>Dosavadní schválený web</strong>
            )}
          </div>
          <div className={styles.stateCard}>
            <span>Pracovní koncept</span>
            {draft ? (
              <>
                <strong>{statusLabel(draft.status)}</strong>
                <time dateTime={draft.createdAt}>{formatDate(draft.createdAt)}</time>
              </>
            ) : (
              <strong>Zatím neuložen</strong>
            )}
          </div>
        </div>
      </section>

      <section aria-labelledby="homepage-copy-title" className={styles.panel}>
        <div className={styles.sectionHeading}>
          <div>
            <p className={styles.eyebrow}>Obsah zůstává HTML</p>
            <h2 id="homepage-copy-title">Texty a tlačítko</h2>
          </div>
          {dirty ? <span className={styles.unsavedBadge}>Neuložené změny</span> : null}
        </div>
        <p className={styles.helpText}>
          Znak klubu, texty, CTA a živá klubová data se zobrazují jako skutečné HTML. Grafický
          editor ani vložený snímek stránky se nepoužívá.
        </p>
        <form action={saveFormAction} className={styles.editorForm}>
          <input name="draftId" type="hidden" value={draft?.id ?? ""} />
          <input name="desktopMediaId" type="hidden" value={selectedDesktop?.id ?? ""} />
          <input name="mobileMediaId" type="hidden" value={selectedMobile?.id ?? ""} />
          <div className={styles.copyGrid}>
            <div className={styles.field}>
              <label htmlFor="homepage-eyebrow">Nadpis nad hlavním titulkem</label>
              <input
                aria-describedby={errorFor("eyebrow") ? "homepage-eyebrow-error" : undefined}
                aria-invalid={Boolean(errorFor("eyebrow"))}
                id="homepage-eyebrow"
                maxLength={80}
                name="eyebrow"
                onChange={(event) => updateCopy("eyebrow", event.currentTarget.value)}
                required
                value={copy.eyebrow}
              />
              {errorFor("eyebrow") ? (
                <span className={styles.fieldError} id="homepage-eyebrow-error">
                  {errorFor("eyebrow")}
                </span>
              ) : null}
            </div>
            <div className={styles.field}>
              <label htmlFor="homepage-title">Hlavní titulek</label>
              <input
                aria-describedby={errorFor("title") ? "homepage-title-error" : undefined}
                aria-invalid={Boolean(errorFor("title"))}
                id="homepage-title"
                maxLength={100}
                name="title"
                onChange={(event) => updateCopy("title", event.currentTarget.value)}
                required
                value={copy.title}
              />
              {errorFor("title") ? (
                <span className={styles.fieldError} id="homepage-title-error">
                  {errorFor("title")}
                </span>
              ) : null}
            </div>
            <div className={styles.field + " " + styles.fullWidth}>
              <label htmlFor="homepage-lead">Úvodní text</label>
              <textarea
                aria-describedby={errorFor("lead") ? "homepage-lead-error" : undefined}
                aria-invalid={Boolean(errorFor("lead"))}
                id="homepage-lead"
                maxLength={500}
                name="lead"
                onChange={(event) => updateCopy("lead", event.currentTarget.value)}
                required
                rows={3}
                value={copy.lead}
              />
              {errorFor("lead") ? (
                <span className={styles.fieldError} id="homepage-lead-error">
                  {errorFor("lead")}
                </span>
              ) : null}
            </div>
            <div className={styles.field}>
              <label htmlFor="homepage-cta-label">Text tlačítka</label>
              <input
                aria-describedby={errorFor("ctaLabel") ? "homepage-cta-label-error" : undefined}
                aria-invalid={Boolean(errorFor("ctaLabel"))}
                id="homepage-cta-label"
                maxLength={60}
                name="ctaLabel"
                onChange={(event) => updateCopy("ctaLabel", event.currentTarget.value)}
                required
                value={copy.ctaLabel}
              />
              {errorFor("ctaLabel") ? (
                <span className={styles.fieldError} id="homepage-cta-label-error">
                  {errorFor("ctaLabel")}
                </span>
              ) : null}
            </div>
            <div className={styles.field}>
              <label htmlFor="homepage-cta-href">Cíl tlačítka</label>
              <select
                aria-describedby={errorFor("ctaHref") ? "homepage-cta-href-error" : undefined}
                aria-invalid={Boolean(errorFor("ctaHref"))}
                id="homepage-cta-href"
                name="ctaHref"
                onChange={(event) =>
                  updateCopy("ctaHref", event.currentTarget.value as HomepageCopy["ctaHref"])
                }
                value={copy.ctaHref}
              >
                <option value="/klub">Klub — /klub</option>
                <option value="/zapasy">Zápasy — /zapasy</option>
                <option value="/kontakt">Kontakt — /kontakt</option>
                <option value="/tym/a-tym">A-tým — /tym/a-tym</option>
              </select>
              {errorFor("ctaHref") ? (
                <span className={styles.fieldError} id="homepage-cta-href-error">
                  {errorFor("ctaHref")}
                </span>
              ) : null}
            </div>
          </div>
          <ActionMessage
            state={dirty && saveState.status === "success" ? initialActionState : saveState}
          />
          <div className={styles.actionRow}>
            <button className={styles.primaryButton} disabled={isSaving || !dirty} type="submit">
              {isSaving ? "Ukládám…" : draft ? "Uložit koncept" : "Vytvořit koncept"}
            </button>
            <p className={styles.helpText}>Uložený koncept zatím není veřejně viditelný.</p>
          </div>
        </form>
      </section>

      <section aria-labelledby="homepage-media-title" className={styles.panel}>
        <div className={styles.sectionHeading}>
          <div>
            <p className={styles.eyebrow}>Jedna sada hero médií</p>
            <h2 id="homepage-media-title">Obrázek pro desktop a mobil</h2>
          </div>
        </div>
        <p className={styles.helpText}>
          Cíl je určený před nahráním. Neověřený soubor zůstává soukromý; server ověřuje obsah
          souboru, skutečný MIME typ, rozměry, limity, práva a použití.
        </p>
        <div className={styles.uploadGrid}>
          <UploadPanel
            fallbackDesktopUrl={readyState.fallbackDesktopUrl}
            media={selectedDesktop}
            onUploaded={setUploadedMedia}
            target="homepage_hero_desktop"
          />
          <UploadPanel
            fallbackDesktopUrl={readyState.fallbackDesktopUrl}
            media={selectedMobile}
            onUploaded={setUploadedMedia}
            target="homepage_hero_mobile"
          />
        </div>
      </section>

      <section aria-labelledby="homepage-preview-title" className={styles.panel}>
        <div className={styles.sectionHeading}>
          <div>
            <p className={styles.eyebrow}>Poslední uložený stav</p>
            <h2 id="homepage-preview-title">Náhled obou variant</h2>
          </div>
        </div>
        <p className={styles.helpText}>
          Náhled zobrazuje poslední uloženou verzi. Neuložené změny se projeví až po uložení
          konceptu.
        </p>
        <div className={styles.previewGrid}>
          <section aria-labelledby="desktop-preview-title" className={styles.previewCard}>
            <div className={styles.previewHeading}>
              <h3 id="desktop-preview-title">Desktop</h3>
              <a
                href={safePreviewSource(previewVersion, "desktop")}
                rel="noopener noreferrer"
                target="_blank"
              >
                Otevřít desktopový náhled
              </a>
            </div>
            <PreviewFrame variant="desktop" version={previewVersion} />
          </section>
          <section aria-labelledby="mobile-preview-title" className={styles.previewCard}>
            <div className={styles.previewHeading}>
              <h3 id="mobile-preview-title">Mobil</h3>
              <a
                href={safePreviewSource(previewVersion, "mobile")}
                rel="noopener noreferrer"
                target="_blank"
              >
                Otevřít mobilní náhled
              </a>
            </div>
            {!selectedMobile ? (
              <p className={styles.helpText}>
                Mobilní médium není vybráno; náhled použije desktopový obrázek jako fallback.
              </p>
            ) : null}
            <PreviewFrame variant="mobile" version={previewVersion} />
          </section>
        </div>
      </section>

      <section aria-labelledby="homepage-publish-title" className={styles.panel}>
        <div className={styles.sectionHeading}>
          <div>
            <p className={styles.eyebrow}>Řízené zveřejnění</p>
            <h2 id="homepage-publish-title">Publikace konceptu</h2>
          </div>
        </div>
        {!draft ? (
          <p className={styles.emptyState}>Nejprve uložte koncept. Veřejná verze se tím nezmění.</p>
        ) : (
          <form action={publishFormAction} className={styles.publishForm}>
            <input name="draftId" type="hidden" value={draft.id} />
            <p>
              Zveřejní se uložený koncept z {formatDate(draft.createdAt)}. Server před publikací
              znovu ověří oprávnění, vazby, médium a práva.
            </p>
            <label className={styles.checkboxField}>
              <input name="publishConfirmed" required type="checkbox" value="yes" />
              <span>Potvrzuji atomické zveřejnění této verze na homepage.</span>
            </label>
            <ActionMessage
              state={dirty && publishState.status === "success" ? initialActionState : publishState}
            />
            {!publishable ? (
              <p className={styles.warningMessage}>
                Publikace je dostupná po uložení všech změn a potvrzení práv k desktopovému médiu i
                případné mobilní variantě.
              </p>
            ) : null}
            <button
              className={styles.primaryButton}
              disabled={isPublishing || !publishable}
              type="submit"
            >
              {isPublishing ? "Publikuji…" : "Publikovat koncept"}
            </button>
          </form>
        )}
      </section>

      <section aria-labelledby="homepage-history-title" className={styles.panel}>
        <div className={styles.sectionHeading}>
          <div>
            <p className={styles.eyebrow}>Bez přepisu historie</p>
            <h2 id="homepage-history-title">Historie verzí</h2>
          </div>
        </div>
        <p className={styles.helpText}>
          Obnova vytvoří nový koncept s původním obsahem. Každá změna i publikace musí zůstat v
          auditní historii.
        </p>
        {history.length ? (
          <ol className={styles.historyList}>
            {history.map((version) => (
              <li className={styles.historyItem} key={version.id}>
                <div>
                  <span className={styles.statusBadge}>{statusLabel(version.status)}</span>
                  <h3>
                    Verze {version.versionNumber}: {version.copy.title}
                  </h3>
                  <p>{formatDate(version.createdAt)}</p>
                </div>
                <RestoreVersionForm action={restoreAction} version={version} />
              </li>
            ))}
          </ol>
        ) : (
          <p className={styles.emptyState}>Zatím není k dispozici žádná předchozí uložená verze.</p>
        )}
      </section>
    </div>
  );
}
