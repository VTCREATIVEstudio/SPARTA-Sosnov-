# SPARTA Sosnová — release readiness (MVP B)

**Decision:** BLOCKED / NO-GO for public launch. **Scope decision:** varianta B výslovně schválena vlastníkem 10. 11. 2026; nejde o schválení release.  
**Technická baseline:** `main` `dfb1fde1ee56443d614127712ff05544c24285de`, PR #66 MERGED, [CI / verify 42829514020](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/42829514020) PASS podle předané evidence.  
**Source of truth for changed launch scope:** [T029-SCOPE-REVIEW](../T029_SCOPE_REVIEW_VARIANT_B.md). Před zahájením jakékoli provozní akce ověřit na poskytovatelích aktuální SHA, stav DB, Vercel a alias.

## Scope MVP B

Povinný produktový cíl: profesionální homepage, základní klubové údaje a kontakt, schválený A-tým/soupiska/hráči, partneři s oprávněnými logy. Zápasy a výsledky **jen jednotlivé ověřené a schválené položky**; sporné záznamy nepublikovat. Tabulka, statistiky, novinky a galerie mohou být v první vlně odloženy, vyřazeny z navigace nebo mít **pravdivé** a vlastníkem schválené prázdné stavy. Kompletní archiv 26 FAČR ID, historická tabulka k 9. 11. 2026 a plný CMS nejsou obecné brány MVP B. Výběr veřejných tras, textů a empty states je stále předmětem samostatného obsahového a UI review.

## Release gates — přehodnocené pro B

| Gate | Stav | Důkaz nutný pro GO |
| --- | --- | --- |
| Code/CI | PARTIAL | Finální kandidát: CI / verify PASS na přesném SHA; artefakt svázaný s tímto SHA. |
| Owner-approved B scope/content | BLOCKED | Seznam veřejných tras, konkrétní texty, aktuální soupisky, partneři, loga a práva; schválené empty states a případné zápasy jednotlivě s důkazem, jednoznačnou identitou a bez konfliktů. |
| Matches (pouze pokud publikovány) | CONDITIONAL / BLOCKED for unapproved records | Nekompletní či sporný zápas nepublikovat. Případná publikace bez FAČR ID vyžaduje zvláštní kontrakt/test identity a deduplikace; dosavadní T030/T031 validátory neobcházet. |
| Official standings (pokud publikovány) | DEFERRED for initial B | Bez schváleného aktuálního oficiálního zdroje nezobrazovat hodnoty ani odvozenou tabulku. Empty state/navigace schváleny v UI QA. Plná tabulková dávka zůstává BLOCKED. |
| Recovery/backup | BLOCKED | Ověřená ochrana a obnovitelnost skutečně používaných DB/Auth/Storage dat. Před produkčními zápisy chráněná úplná záloha a izolovaná obnova; M4 je pouze syntetický PASS. Jiná hranice pouze po novém samostatném bezpečnostním schválení. |
| Database security | BLOCKED | RLS, role/granty/DEFAULT ACL/TRUNCATE, RPC a denied-path tests; žádné neodsouhlasené produkční migrace. |
| Preview and UX/a11y/SEO | BLOCKED | Izolované chráněné Preview s vybraným obsahem; 320/390/768/1440, klávesnice, focus, kontrast, reduced motion, canonical/robots/sitemap/404/performance; žádné sporné sportovní widgety. |
| Hosting, domain, public access | BLOCKED | Ověřený projekt a env, DNS/TLS, doména→alias→deployment→SHA, Issue #58, ověřené bezpečné zpřístupnění anonymním uživatelům. |
| Monitoring and rollback | NOT VERIFIED | Alarm k odpovědné osobě, nácvik rollbacku a postflight. |
| Owner release GO | BLOCKED | Samostatně schválené přesné SHA/artefakt, nasazení, publikované sekce a obsah (a případné DB operace). |

## No-go a důležité rozdíly

- **Neblokovat B jen kvůli odloženému obsahu:** všech 26 detailních FAČR ID, historický snapshot 9. 11., deset soupeřských FK pro nepublikované zápasy, nevydané novinky/galerie a CMS.
- **Nikdy nepřeskakovat aktivní bezpečnostní/provozní brány** ani nepovažovat CI za owner GO. P0/P1 vztahující se k publikovanému rozsahu musejí být uzavřeny.
- **T031-03 `can_apply: false` zůstává zachováno.** Neopravňovat data přes ad hoc SQL nebo nový neauditovaný import.
- Vercel build pro PR #66 je zrušený; poslední READY Production zůstává na starším commitu. Před release provést aktuální read-only ověření URL a aliasů.
- Žádný merge, produkční zápis, změna deploy nastavení či veřejný přístup není tímto scope review autorizován.

## Promotion acceptance

1. Vytvořit a schválit přesný release manifest SHA/artefaktu, vybraných tras, obsahu/assetů, případné dávky a cíle.
2. Ověřit příslušný recovery důkaz a security review; všechny plánované zápisy potřebují zvláštní GO.
3. Projít chráněné Preview, content/empty state, SEO a dostupnost, odzkoušet monitoring a rollback.
4. Samostatný vlastnický GO pro release, poté řízené nasazení a ověření doména→deployment→SHA.
5. Neautentizovaně otestovat veřejné trasy, metadata, prázdné stavy a přístupy; zapsat postflight.
6. T029 uzavřít jen po splnění všech **použitelných** braní B a souhlasu vlastníka.
