# T023 — Veřejné hráčské stránky

**Stav:** REVIEW — lokální gate dokončen, PR CI a review čekají

**Větev:** `codex/t023-public-players`

**Základ:** `origin/main` (`ff45a4057fcfed208ea8878083171e23a5d10c89`)

## Cíl a rozsah

Zpřístupnit `/hraci` a `/hraci/[player-slug]` v existujícím public shellu.
Seznam zobrazí každého publikovatelného hráče jednou; detail ukáže jeho
současnou veřejnou identitu a všechna právě platná členství. Týmová soupiska
odkáže na platný hráčský detail.

## Datový a soukromý kontrakt

- Hráč má `publication_status = published` a alespoň jedno členství se
  `status = active`, platné dnes v časové zóně `Europe/Prague` (`starts_on` a
  `ends_on` včetně mezních dnů), v aktivním `team_seasons` aktuální aktivní
  `seasons` a aktivním `teams`.
- Seznam i detail používají stejný publikační filtr. Více současných členství
  jednoho hráče se zobrazí deterministicky a bez duplicity hráče v seznamu.
- Veřejný DTO obsahuje jen `displayName`, stabilní `slug`, volitelnou platnou
  fotografii z aktivního `club-public` média, název a slug týmu, název sezony;
  v detailu navíc číslo dresu, pozici a kapitánství přímo z příslušného
  membership záznamu. Technická ID zůstávají pouze uvnitř datové vrstvy.
- Životopis, datum narození, kontakty, auth/profile údaje, interní metadata a
  auditní údaje nejsou součástí veřejného DTO. Historické členství a
  statistiky se v T023 nezobrazují; autoritativní statistický zdroj v
  nasazeném modelu není.
- Public čtení je `server-only`, s anonymním cookie-free Supabase klientem,
  existující RLS, explicitními selecty, validací odpovědi, bezpečnými chybami,
  omezenými dávkami a 300s cache/revalidací. Žádný service-role přístup.

## Stavy a SEO

- Neplatný/neexistující slug, nepublikovaný hráč nebo hráč bez aktuálního
  platného členství vrací 404.
- Prázdný seznam a nedostupná data mají bezpečný stav. Chybějící fotografie
  nepřidává náhradní obrázek; chybějící statistiky nepřidávají vymyšlená čísla.
- Jen neprázdný validní seznam a platné detaily jsou indexovatelné a mají
  route-specific canonical. Sitemap obsahuje výhradně stejné validní hráčské
  URL. Open Graph používá schválené veřejné klubové médium.

## Scope guard a acceptance criteria

Bez DB migrací, RLS, seedu, nových závislostí, CMS, administrace, auth změn,
uploadu, formuláře, analytiky, jiných sportovních rout nebo externího API.
Acceptance vyžaduje ověřené filtry, privacy allowlist, správné 404/empty/error/
loading stavy, SEO, klávesnici, responzivitu bez horizontálního přetečení při
320, 390, 768 a 1440 px a žádné fiktivní údaje.

## Quality gate a předání

Prettier, ESLint, TypeScript, unit/component/integration testy, oba produkční
buildy včetně missing-env HTTP smoke, dependency audit, secret scan, public
bundle boundary a Playwright E2E. PR CI musí navíc potvrdit Supabase/RLS.
Po lokálním ověření se zde zapíší skutečné výsledky a ticket přejde na REVIEW.
Následuje commit, push a PR do `main`; CI a review se vyhodnotí. **Nemergovat.**

## Lokální evidence (27. 9. 2026)

- Čistá kopie 210 souborů bez tří existujících nesledovaných vnořených checkoutů:
  `SPARTA-Sosnov-`, `WEB-SPARTA-Sosnov-` a `copilot-worktrees/`. Tyto adresáře
  nejsou součástí T023 a nebyly upraveny ani zahrnuty do commitu.
- ESLint: PASS; TypeScript: PASS; Vitest: 89 PASS, 4 volitelné SKIPPED.
- Cílený Prettier: PASS; celý projekt s `--end-of-line auto`: PASS. Výchozí
  Windows `format:check` označil 92 nezměněných souborů s CRLF; obsahové
  formátování prošlo a nesouvisející soubory nebyly přeformátovány.
- Produkční build s lokální veřejnou HTTP fixture: PASS. Hráčský seznam,
  detail, canonical, sitemap, 404, klávesnice a overflow ve 320/390/768/1440 px:
  Playwright 7/7 PASS. Osm screenshotů bylo vizuálně zkontrolováno.
- Produkční build bez veřejné Supabase konfigurace a HTTP smoke obou hráčských
  rout: PASS; bezpečný noindex stav bez technických údajů, hráči nejsou v
  missing-env sitemapě.
- Produkční dependency audit: 0 zranitelností; secret scan: PASS; kontrola
  `.next/static` na admin/service-role symboly: PASS.
- Skutečný lokální Supabase/RLS běh: **NEOVĚŘENO** — Docker/Podman ani veřejná
  konfigurace nejsou dostupné. Rozhodující integrační a databázový důkaz musí
  dodat PR CI s čistým Supabase.
- Při E2E kontrole byl odstraněn detailový route loading, protože streamovaná
  odpověď měnila HTTP 404 na 200. Navigace zůstává mobilní do šířky 60rem, aby
  nová položka při 768 px nepřetékala.
