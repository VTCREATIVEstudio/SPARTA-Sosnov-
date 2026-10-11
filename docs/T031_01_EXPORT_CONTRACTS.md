# T031-01 — offline exportní kontrakty

**Stav:** DONE — PR #39 squash-mergeován jako `f8bcd3d0c761ff28772f67a37c1959785f5c972c`; post-merge CI `38115531619` **SUCCESS**. **T029: BLOCKED.**
**Rozsah:** striktní verzované kontrakty, syntetické fixtures a negativní testy.
Tento ticket **neobsahuje exporter, připojení, upload, executor ani produkční operace**.
Detailní budoucí postup je ve [schváleném plánu PR #37](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/pull/37).

## Přidané kontrakty

`scripts/content-intake/t031-contracts.ts` definuje:

- `targetIdentitySchema`: environment pouze `local`/`preview`, cílový slug, projekt ref, DB host/port/name a přesný Storage origin; žádné tokeny či credentials. HTTP pouze lokální loopback.
- `exportProtocolSchema` v1: snapshot v2, export ref, čas, konzistentní read-only isolation, 14 explicitních počtů a SHA-256 projekcí (5 datových tabulek a 9 katalogů), migrační fingerprint a hash snapshotu. Označení `not-yet-proven` je povinné: vytvořený JSON není důkaz skutečné úplnosti ani oprávněného čtení.
- `envelopeSchema` v1: run/batch ID, jednoznačný cíl, git SHA, verzi nástroje, fingerprint a kanonické hashe dávky, snapshotu, offline reportu, manifestu a exportního protokolu.
- Nezávislá review reference, časové omezení a SHA-256 přes celý obsah obálky mimo review. Hash **není digitální podpis** a reference nemůže sama autorizovat zápis.
- `inspectT031Contracts`: čistá offline kontrola, která vyžaduje důvěryhodný allowlist přesných cílů, explicitní seznam zakázaných produkčních refs/DB hostů a nezávislý review záznam `accepted-for-planning`. Neznámý cíl, nesoulad hashů/počtů, chybějící nebo odvolané review, stale snapshot, neplatné časy či schéma znamenají `BLOCKED`. Plný report se znovu přepočítá pomocí původního T030 plánovače; podvržený report nebo dosud otevřené položky `reviews` jsou rovněž `BLOCKED`. Výstup obsahuje pouze kódy chyb a **vždy `can_apply: false`**.

Žádný důvěryhodný cíl, seznam produkčních cílů, skutečný approval či schválený operátor není uložen do repozitáře. Hodnoty v testech jsou výhradně syntetické a nezakládají skutečný grant.

## Testy

`tests/unit/t031-contracts.test.ts` používá existující syntetickou T030 fixture a offline planner. Ověřuje kontrakty, přesných 14 projekcí, immutable hash binding, unknown/production spoofing, zákaz non-loopback HTTP, altered/expired/revoked approval, chybějící manifest, report s falešným `can_apply`, podvržený bezchybný report, otevřené `reviews`, neznámé pole s tajemstvím, neměnnost vstupů a nepovolení apply.

## Hranice a otevřená rozhodnutí vlastníka

1. **Export role/operátor:** kdo smí úplně číst všech 14 projekcí v jedné `REPEATABLE READ READ ONLY` DB transakci, včetně RLS-hidden řádků. Rozhodnutí ani živý exporter nejsou součástí tohoto PR.
2. **Trust registry:** ověřený seznam neprodukčních a produkčních identit a jejich bezpečné uložení. Dodání seznamu do funkce je závazek volajícího, nikoli autentizace proti živému projektu.
3. **Soukromé artefakty/retence:** přístup, uložení a délka uchování snapshotu, manifestu a approval evidence.
4. **Práva a média:** skutečné fotografie, profil variant a byte validace patří do T031-03/04; samotný manifest hash neověřuje soubory.
5. **Chybějící obsahové kontrakty:** další entity, soupisky, tabulky, klubové stránky či nastavení nejsou součástí T030 batch v1 a nesmí být doplněny implicitně.

Výstup `CONTRACT_CHECK_ONLY` znamená pouze **lokální strukturální shodu poskytnutých souborů**, ne důkaz DB úplnosti, skutečného schválení či práva spouštět další krok. Exporter T031-02 musí samostatně prokázat identitu živého cíle, RLS completeness, konzistentní počty a migrační historii. Produkční režim je zakázán.

**STOP:** V rámci T031-01 neproběhl živý export, upload ani DB zápis. T031-01 nevytvořilo žádné produkční oprávnění. T031-02 nebylo zahájeno a vyžaduje samostatné schválení vlastníka.
