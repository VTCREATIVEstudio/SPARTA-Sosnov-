# PR #103 — vyšetření dependency auditu

## Náprava a aktuální stav

[PR #104](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/pull/104) opravilo
Vite a semver a bylo sloučeno na `0fc000cade253cf513a5b0caff88c7a0c4c3ecfa`.
[Post-merge CI](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/49988174085)
skončilo PASS. [CI PR #104](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/49985261908)
ověřilo zdroj `4e3ac724b2869fe0969d21492db56f505c559b42`.
Níže je historická příčina původního selhání PR #103. Jeho aktualizovaný
head vyžaduje vlastní CI.

**Původní stav k 17. 12. 2026** — CI FAIL, oprava závislostí vyžaduje samostatný úkol.

[CI run 49963757044](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/49963757044)
selhal na `npm run security:dependencies`, tedy `npm audit --audit-level=high`.
Head `861c1fea3056550589029309e8034467f7058e36`, base
`feb92911113f2c9767675352f2e3553adef421c3`. PR mění pouze dokumentaci
`AGENTS.md`; manifest ani lockfile se proti base nezměnily. Audit tedy odhalil
existující stav závislostí. Lokální opakování auditu nad lockfilem našlo jeden
critical a jeden moderate nález. Produkční audit s `--omit=dev` našel jeden
moderate nález.

## Nálezy a využití

- **Critical — Vite**, [GHSA-p4f5-76q4-ffq7](https://github.com/advisories/GHSA-p4f5-76q4-ffq7).
  Přímá vývojová závislost, lockfile obsahuje `vite@8.3.5`. Používají ji
  Vitest 4.1.12, `@vitest/mocker` a `@vitejs/plugin-react` 6.1.0.
  Pro řadu 8.3 je oprava v 8.3.7. Advisory popisuje vzdálené spuštění kódu
  při výslovném vystavení Vite dev serveru do sítě. Projektové skripty
  spouštějí vývojový web přes Next.js a testy přes Vitest. V kontrolované
  konfiguraci nebylo nalezeno síťové vystavení Vite. Skutečné externí
  vystavení na vývojových strojích nebylo ověřeno.
- **Moderate — semver**, [GHSA-rfgr-cjwv-66j6](https://github.com/advisories/GHSA-rfgr-cjwv-66j6).
  Tranzitivně jsou přítomny 6.3.1 a 7.8.5. Řada 6 prochází přes ESLint
  a `node-exports-info`, řada 7 přes `is-bun-module` a `sharp`.
  Advisory popisuje blokování event loop při parsování útočníkem dodaného
  dlouhého rozsahu verzí. Opravy pro tyto řady jsou 6.3.2 a 7.8.6.
  Produkční audit označil vnořený `sharp/node_modules/semver` 7.8.5.
  Přímé použití semver v aplikačním kódu nebylo nalezeno. Dosažitelnost
  nedůvěryhodného rozsahu v produkci nebyla prokázána.

## Doporučení

Založit samostatný bezpečnostní úkol pro kompatibilní aktualizaci Vite na
opravenou verzi a tranzitivních verzí semver na opravy v příslušných řadách.
Ověřit omezení nadřazených balíčků, zejména přesnou vazbu na `sharp` a jeho
rozsah semver. Přednost mají kompatibilní upstream aktualizace. Změny lockfile
a případné změny deklarovaných rozsahů musí projít samostatným review.
Ověřit čistou instalaci, plný i produkční audit, testy a standardní CI.
Nepoužívat `npm audit fix --force` ani nevypínat kontrolu.

[Registr rozhodnutí](DEPENDENCY_DECISIONS.md) eviduje dřívější opravy Vite
a dalších vývojových nástrojů i schválené použití `sharp`. Dřívější audit
z 23. 10. 2026 měl jiný rozsah a jeho výsledek neplatí pro dnešní advisory.

## Rozsah CI

Instalace, formát, lint, typecheck a unit/component testy v uvedeném běhu
prošly. Secret scan, build, databázové a E2E kontroly byly přeskočeny po
selhání auditu. Tento běh zůstal zablokovaný. Následnou opravu dokládá PR #104 výše.
Tento dokument neuděluje souhlas s merge ani deploymentem.
