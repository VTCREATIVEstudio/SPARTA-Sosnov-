# T022 — bezpečnostní aktualizace Next.js a sharp

## Stav, cíl a rozsah

- Fáze: Security; stav: **DONE**.
- Vlastník schválil ticket až po PR a review dne 9. 9. 2026.
- Téhož dne schválil doplnění tranzitivního `sharp@0.35.4` a jeho platformních balíčků.
- Větev `codex/t022-next-security` vychází z `origin/main` na `d507e5a`.
- Vlastník schválil merge dne 18. 9. 2026.

Odstranit kritickou zranitelnost existujícího `next@16.3.2` aktualizací
`next` a `eslint-config-next` na ověřenou opravenou verzi `16.3.3`.
[Oficiální advisory GHSA-p293-qw3h-jr36](https://github.com/vercel/next.js/security/advisories/GHSA-p293-qw3h-jr36)
popisuje neautentizované RCE na Windows hostech s Pages/App Routerem bez
Cache Components. Dotčené verze jsou `>=16.0.0 <16.3.3`; oprava je `16.3.3`.

Součástí je i patch existující optional závislosti `sharp@0.35.3` na `0.35.4`
pro high nález [GHSA-rgj7-g3m4-5g8c](https://github.com/lovell/sharp/security/advisories/GHSA-rgj7-g3m4-5g8c).
Oprava je v rozsahu Next.js `^0.35.3`; nepřidává se přímá závislost ani override.

Změny: `package.json`, `package-lock.json`, evidence závislostí, registr ticketů,
`CURRENT_STATE.md` a tento report. Lockfile aktualizuje platformní Next/sharp/libvips balíčky a
zachovává ostatní verze i optional záznamy.
Aplikační chování má zůstat kompatibilní, bezpečnostní opravu dodává framework.

Mimo rozsah: nové funkce, T020/T021 implementace, databáze, RLS, secrets, změny
CI pravidel, deployment a plošná aktualizace dalších závislostí.

## Acceptance criteria a kontroly

1. Oba přímé balíčky mají přesnou verzi `16.3.3`; Next transitive balíčky jsou sladěné.
   `sharp` má `0.35.4` s odpovídajícími platformními balíčky a libvips `1.3.3`.
2. Čisté `npm@11.17.0 ci` přijímá lockfile a nezmění jej.
3. Lint, TypeScript, stávající testy a produkční build projdou.
4. Dependency audit nehlásí původní zranitelnost a secret scan projde.
5. Homepage, public shell, SEO, responzivita, klávesnice a missing-env fallback
   projdou stávajícími regresními testy a produkčním smoke ověřením.
6. Finální PR CI ověří přesný head včetně skutečného čistého Supabase/RLS.

## Lokální výsledky a review

- `npx --yes npm@11.17.0 ci`: PASS; lockfile se nezměnil.
- ESLint a TypeScript: PASS; Vitest po čisté instalaci: **53 PASS / 3 SKIPPED**.
- Produkční build s anonymní veřejnou HTTP fixture: PASS; Playwright **17/17 PASS**.
- Build bez veřejné konfigurace: PASS; homepage HTTP 200 s bezpečnou hláškou,
  bez kontrolovaných technických detailů; čtyři viewport screenshoty bez overflow.
- Browserové scénáře ověřují public shell, homepage, canonical/robots, 404,
  hero preload, mobilní menu, skip link a reduced motion.
- Secret/admin boundary v `.next/static`: PASS.
- `sharp@0.35.4`: PNG/JPEG/WebP/AVIF encode/decode a skutečný HTTP request přes
  `/_next/image` s WebP odpovědí a zmenšením na 128 px: PASS.
- Screenshot review homepage při 320 a 1440 px po patchi: PASS; žádná vizuální regrese.
- `npm run security:dependencies`: **PASS — 0 produkčních zranitelností**.
- Prettier nad LF Git indexem: **81 souborů PASS**; lokální `--end-of-line auto`,
  staged secret scan a `git diff --cached --check`: PASS. Windows CRLF baseline
  se plošně nepřeformátovává; CI ověřuje checkout s LF.
- Vlastní review: manifest a lockfile odpovídají patchi rodiny Next.js a sharp;
  unrelated `fastq`, optional `@emnapi` a metadata ostatních balíčků zachována.
  Není to nezávislé schválení review.

Původní Next.js critical nález opravuje `16.3.3`, následně zachycený high nález
sharp opravuje schválená verze `0.35.4`. Audit gate zůstává beze změny.

Rozšířený audit včetně dev dependencies hlásí ještě existující high nález
`js-yaml` [GHSA-2883-xcg3-v3hh](https://github.com/advisories/GHSA-2883-xcg3-v3hh).
Není součástí produkčního audit gate ani schváleného Next patche; je evidovaný
jako samostatný bezpečnostní follow-up. Žádný plošný `npm audit fix` nebyl použit.

## Closeout evidence

- Pull Request #17 byl squash-mergeován jako
  `436c580d487859137caff60599b58269dea5d616`.
- Finální PR head `8a9ea4bee38e102d9ee326943951120efa5548aa` ověřilo CI
  `34285615311`: **PASS**.
- Post-merge CI `35397772960` na přesném merge SHA: **PASS**, včetně čisté
  instalace, formátu, lintu, TypeScriptu, testů, dependency/secret auditů, obou
  buildů, missing-env smoke, čistého Supabase, Storage smoke, DB lint/advisors,
  pgTAP/RLS a E2E.
- T022 je `DONE`; T020 převzalo opravu z `origin/main` a musí projít vlastním
  finálním ověřením.

## Rizika a další krok

Patch mění framework a platformní kompilátor; kompatibilitu proto ověřují
produkční buildy a stávající browserové scénáře. Lokální HTTP fixture není
důkazem RLS. Skutečný lokální Supabase není dostupný bez Docker/Podman runtime;
ověření databáze zajišťuje PR CI.

T022 samo nedokončuje veřejný web ani launch. Samostatný dev dependency follow-up
pro `js-yaml` zůstává otevřený; produkční audit T022 je čistý.
