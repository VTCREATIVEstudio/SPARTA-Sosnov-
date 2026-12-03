# MASTER 03 — veřejný web a správa obsahu

**Stav:** LOCAL QA PASS · GITHUB INTEGRATION PENDING · **Výchozí `main`:**
`4885836d9cde400e37f8674a8c58b9882ba32437` · **Větev:**
`codex/master-03-public-web`

Tento záznam stanoví původ veřejných dat, pravidla jejich změn a hranice
zveřejnění. Lokální QA a vizuální důkazy jsou dokončeny. Přesný PR HEAD, CI,
chráněné Preview, nový `main` SHA a post-merge CI se doplní po ověření.

## Zdroje, provenience a aktualizace

| Oblast | Autoritativní vstup a co dokládá | Pravidlo aktualizace / veřejné projekce |
| --- | --- | --- |
| Rozpis a výsledky | Vlastníkem schválený historický CSV v `deliverables/sources/Sparta_Sosnova_Rozpis_ChatGPT.csv`, SHA-256 `2d62bd831216ae5075837de47c03679103dcee55ca815f649720e795ddd5b104`; jeho owner-confirmed souhrn: 26 zápasů, 13 výsledků. Data jsou schválený historický snapshot, nikoli nezávislé ověření FAČR. | Vstupuje přes kontrolovaný import se `data_import_batches`; další zápasy/výsledky se mění pouze v `/admin/matches` s capability `sports.manage`, Zod/RPC validací a auditní referencí na zdroj. Bez doloženého oficiálního ID/URL se ID ani odkaz nedoplňují. Rozpis a skóre se zveřejní jen při aktivním `is_public`; odehraný zápas musí mít obě skóre. Čas se zadává v `Europe/Prague`. |
| Tabulka | Vlastníkem schválené XLSX `deliverables/sources/SPARTA_SOSNOVA_Tabulka_souteze_2026-2027_AUDIT(1).xlsx`, SHA-256 `7fff9722c55e017054a133fcd5147f9f3c2d92a0bff56ea0005a836628b3a5e4`; snapshot zachycen `2026-11-09 07:18`, pásmo `UNKNOWN`. Poslední řádek je částečně rekonstruovaný; původní snímky chybí. | Importní provenience je verzována v `data_import_batches`/`standing_snapshots`. Změny probíhají jen v pracovním klonu s validačními rovnicemi; každý změněný řádek vyžaduje zdrojovou referenci. Publikace snapshotu zůstává explicitní, ale veřejná routa `/tabulka` nadále respektuje schválené T029-B-02 `noindex`/mimo navigaci a sitemap. Historická tabulka se tímto úkolem nezmění na „aktuální“ soutěžní tabulku. |
| Soupiska | Vlastníkem schválený historický snapshot `approved_roster_snapshot_players.csv`, SHA-256 `ed04c6eab43aef249be450511c931b32167608f1300a5e870d0f847103878e06`, 36 hráčů. Identita a vazby jsou interní; externí ID se nedoplňují odhadem. | `/admin/players`, `sports.manage`, validované serverové akce a stávající administrační RPC. Každá změna vyžaduje auditní zdrojovou referenci. Veřejná soupiska zobrazuje jen publikovaný profil a aktivní členství. Fotografie vyžaduje samostatně doložená práva; jinak zůstává dekorativní silueta. |
| Vedení a realizační tým | Vlastníkem potvrzené funkce z `docs/T031_OWNER_DECISIONS_2026-2027.md`: Pavel Košík — předseda; Otomar Němeček — čestný prezident. Starší MASTER 02 migrační záznam obsahoval překlep „Otakar“ a nesprávnou roli; oprava je aditivní, bez mazání historie. Ostatní osoby ani role se nevymýšlí. | `/admin/staff` pracuje jen s aktivním A-týmem a aktuální aktivní sezonou. `sports.manage`; nové profily jsou draft a nová členství neaktivní, zveřejnění je samostatná akce. Profil i role musí mít auditní zdrojovou referenci. Veřejně se zobrazí jen publikovaný profil s aktivním členstvím. |
| Partneři | Schválené `approved_partner_records.csv`, SHA-256 `830454fb60973451d095021b0811f358b04850ddcc55d98fb590ddf2297466b6`, a tři loga s hashi v `deliverables/MASTER_02_OWNER_DECISION.md`. Nejsou doloženy další webové adresy, partnerství ani loga. | `/admin/partners`, `partners.manage`; název, kategorie, URL pouze HTTPS, popis a pořadí validuje Zod. Nový záznam je neaktivní. Aktivace nastane až po potvrzení identity, kategorie, odkazu a oprávnění k logu; neznámé logo používá bezpečný placeholder. Změny zapisují auditní zdrojovou referenci. |
| Kontakty | Jediným aplikačním zdrojem veřejných kontaktů je JSON `site_settings.contact`, který čtou klubová prezentace, homepage a `/kontakt`. Vlastník kontakty dříve potvrdil; konkrétní hodnoty nemají připojenou importní dávku, proto se v tomto reportu neopakují ani se nic nedoplňuje. | `/admin/settings`, pouze capability `settings.manage` (Super Admin), aktualizuje jen známá kontaktní pole a zachová ostatní klíče JSON. Validuje e-mail/telefon a maximální délky. Každá změna vyžaduje referenci; audit ukládá pouze booleany změněných polí a referenci, nikdy hodnoty kontaktů. `site-settings`/`homepage` cache se obnoví pro `/`, `/klub` a `/kontakt`. |

### Auditní zdrojová reference

Každá editace obsahu vyžaduje krátkou referenci na schválený zdroj, datum,
interní rozhodnutí nebo kontrolní součet. Aplikační validace odmítne chybějící,
krátkou, příliš dlouhou nebo řídicími znaky znečištěnou hodnotu; serverová akce
ji připojí k existující auditní události. Auditní zápis neobsahuje kontaktní
hodnoty ani jiné osobní údaje. Reference dokládá deklarovaný původ změny, sama
neověřuje pravdivost zdroje. Při chybě auditního zápisu UI výslovně oznámí, že
obsah byl uložen bez potvrzeného auditu.

Historické soubory a snapshoty zůstávají beze změny. MASTER 02 data jsou
schválena pro řízené použití, nikoli nezávisle ověřena nebo živě synchronizována.
Aktualizace sportovních dat vyžaduje důvěryhodný nový zdroj a ověření
autorizovaným editorem. Neexistuje automatická synchronizace s FAČR.

## Rozsah veřejných tras a designu

- Primární navigace zachovává schválený řez: Domů, Klub, Týmy, Hráči, Zápasy,
  Partneři a Kontakt; v mobilu musí zůstat ovladatelná klávesnicí.
- Veřejné změny z CRUD se invalidací cache promítnou do příslušných tras; obsah
  se bez důvodu neskrývá ani nevytváří zástupná fakta.
- `/tabulka`, `/statistiky`, `/novinky` a `/galerie` zůstávají dle T029-B-02
  mimo primární navigaci a sitemap s pravdivým `noindex`/empty/unavailable
  stavem. `/foundation` zůstává vývojovou ukázkou bez release obsahu.
- Homepage používá schválený klubový SVG znak a schválený AI-assisted hero jako
  marketingový vizuál, nikoli dokumentární fotografii. Tři portrétní rámy
  používají abstraktní siluety a jasnou informaci o čekajícím schválení fotografií.
  Nepřidává se hráčská identita, externí asset ani carousel mimo schválený scope.
- Vizuální pravidla: Design_System a BRAND_GUIDELINES, černá/bílá/zlatá,
  typografická hierarchie, kontrast, dotykové cíle nejméně 44 px a respekt k
  `prefers-reduced-motion`.

## Ověření a důkazy

| Oblast | Stav | Evidence |
| --- | --- | --- |
| Zdrojová governance / provenience | IMPLEMENTED · PASS | Autoritativní snapshoty, SHA-256, datum/pásmo `UNKNOWN` tam, kde chybí, auditní reference a pravidla zveřejnění jsou zdokumentované výše. Živý import FAČR se nepřidává. |
| Capability, validace a veřejné promítnutí | PASS · izolovaná DB | pgTAP/RLS: 11 souborů / 301 testů; DB lint/advisors bez chyb. Izolované CRUD E2E: 6/6; partneři, hráči, zápasy, verzovaná tabulka, vedení a kontakty ověřeny včetně veřejného promítnutí a validace. |
| Trasy, responzivita, klávesnice a accessibility | PASS | `artifacts/master03/visual-audit.json`: 87 status vzorků, 29 tras × mobil 390 px / tablet 768 px / desktop 1440 px, 0 browser errors, 0 WCAG 2.2 A/AA nálezů. Keyboard skip-link/menu, 404 i overflow byly ověřeny. |
| Screenshoty a výkon homepage | PASS · lokální loopback | 27 klíčových screenshotů v `artifacts/master03/screenshots/` (6 veřejných a 3 admin obrazovky × 3 viewports). `artifacts/master03/performance-audit.json` zaznamenává pro mobil/tablet/desktop FCP 128/68/52 ms, LCP 164/100/52 ms, CLS 0, po 22 same-origin resources a 0.90/0.57/0.68 MB encoded zdrojů. Jde o lokální browser sample, ne produkční síť. |
| Prázdná, chybová a naplněná data | PASS | Produkční E2E prázdné DB 1/1; no-env fallback 1/1; komponentové testy pokrývají prázdný/chybový stav hráčů, týmů, zápasů, galerie a klubu; naplněný import a CRUD průtok prošly izolovaným E2E. |
| Format/lint/typecheck/unit/build/E2E | PASS · lokálně | `npm run format:check`, `npm run lint`, `npm run typecheck`, `npm test` (58 souborů PASS / 1 SKIP; 435 PASS / 6 SKIP), produkční build a vizuální Playwright 1/1 prošly. Secret scan PASS; dependency audit 0 vulnerabilities. |
| DB lint/advisors/recovery/performance | PASS · syntetické | Izolovaná reset/import/recovery sada PASS; PostgREST anonymous GET/POST, stránkovací limit a 50 ms RPC timeout PASS. T035 benchmark ověřil paritu na 10k/100k/300k zápasech; při 300k řádcích median první stránky klesl z 2.6–2.9 s na 176–204 ms, stránkovací hranice 100 z 3.3 s na 217 ms a 4 souběžné deep queries z 8.7 s na 677 ms. Dočasný diskový zápis klesl z 98.5 MB na 9.2 MB. |
| GitHub CI, chráněné Preview, merge, post-merge CI | PENDING | Doplnit ověřený PR, přesný CI/Preview SHA, zachování větve, nový `main` SHA a post-merge CI po dokončení. Produkce se nemění. |

## Lokální QA a omezení důkazů

- Izolovaná Supabase scratch instance je oddělená na loopback portech 58121/58122.
  Zdrojový import se ověřil proti kontrolním součtům: 26 zápasů / 13 výsledků,
  14 řádků snapshotu tabulky, 36 hráčů a 3 partneři. Scratch byl následně
  resetován na seed a prázdný zápasový stav ověřen v produkčním buildu.
- Syntetická recovery kontrolovala migrace, role/granty/RLS, data, Auth login,
  anonymní Storage zákaz a snapshot rollback; cleanup všech jejích kontejnerů,
  sítí, volumes a dočasných souborů prošel. Není to obnova produkční zálohy.
- `tests/e2e/master02-admin-flow.spec.ts` používá jednorázové testovací identity
  pouze v izolované DB. E2E neukládá hesla do reportu ani aplikace.
- Perf měření je lokální Chromium na loopbacku bez externí latence. Pozorování
  používá browser Performance API; neprohlašuje produkční Core Web Vitals.
- Screenshoty zobrazují schválený klubový znak, schválený AI-assisted hero jako
  marketingový vizuál, anonymní siluety a schválená dodaná partnerská loga.
  Nejsou prezentací skutečných fotografií hráčů.
- Úspěšný lokální test ani syntetický recovery nenahrazují přesné GitHub CI,
  chráněné Preview nebo skutečnou obnovu produkční zálohy.
