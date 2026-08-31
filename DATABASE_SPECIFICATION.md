# Databázová specifikace F2

Stav: kandidát pro bezpečnostní audit před administrací  
Datum: 2026-08-31  
Autoritativní zdroj implementace: `supabase/migrations/`

## 1. Rozhodnutí

- Supabase Auth je jediný zdroj identity. `profiles.id` je současně FK na `auth.users.id`.
- Autorizace je capability-based. Schválené role jsou pouze `super_admin`, `content_admin` a `sports_admin`.
- Každá aplikační tabulka má zapnuté Row Level Security.
- Výsledek je součástí `matches`; samostatná tabulka `results` záměrně neexistuje.
- Soutěžní tabulka je ručně spravovaná. Body proto nejsou dopočítávané pevným pravidlem 3–1–0; databáze ukládá ověřenou hodnotu z oficiálního zdroje.
- Obsah článků a stránek je strukturovaný `jsonb`, ne neomezené HTML.
- Média mají oddělená metadata a objekty v Supabase Storage. Oba buckety jsou privátní; veřejné varianty čte anonymní role přes omezenou Storage policy.
- Audit log je append-only. Přímé zápisy z uživatelské role nejsou povoleny; zapisuje pouze důvěryhodná serverová vrstva se `service_role` a klíč nikdy neopustí server.
- Capability helper je `SECURITY DEFINER` funkce v neveřejném schématu `private`, kontroluje vždy aktuální `auth.uid()` a anonymní role ji nemůže volat.
- Data API granty jsou explicitní a oddělené od RLS; migrace nespoléhají na měnící se výchozí nastavení Supabase projektu.

## 2. Domény a tabulky

| Doména | Tabulky | Účel |
|---|---|---|
| Identity | `profiles`, `roles`, `capabilities`, `role_capabilities`, `user_roles` | Identity, klubové role a jemnozrnná oprávnění |
| Média | `media_assets`, `storage.buckets`, `storage.objects` | Metadata, veřejné varianty a originály |
| Klub a sport | `seasons`, `teams`, `team_seasons`, `players`, `player_team_memberships`, `staff_members`, `team_staff_memberships` | Soupisky, pozice, čísla dresů a realizační tým po sezonách |
| Soutěže | `competitions`, `competition_editions`, `competition_team_entries`, `opponents`, `venues` | Ročníky soutěží, soupeři a místa |
| Zápasy | `matches`, `standing_entries` | Program, výsledky a ručně ověřená tabulka |
| Obsah | `article_categories`, `club_pages`, `articles`, `galleries`, `gallery_media`, `events` | Publikovatelný klubový obsah |
| Partneři | `partner_tiers`, `partners` | Úrovně partnerství, pořadí a aktivace |
| Provoz | `site_settings`, `redirects`, `audit_log` | Globální nastavení, SEO, přesměrování a audit |

## 3. Klíčová integritní pravidla

- Nejvýše jedna aktuální sezona.
- Nejvýše jeden aktivní kapitán v týmové sezoně.
- Aktivní číslo dresu je v týmové sezoně unikátní.
- Odehraný zápas musí mít celé nezáporné skóre; neodehraný zápas skóre mít nesmí.
- Poločasové skóre je povoleno jen u odehraného zápasu a musí být uvedeno pro oba týmy.
- Řádek tabulky reprezentuje právě jeden interní tým nebo jednoho soupeře.
- `played = won + drawn + lost`; pozice a tým jsou v soutěžním ročníku unikátní.
- Slugy, HTTPS odkazy, časové intervaly, velikosti médií a povolené MIME typy mají databázová omezení.
- Cizí klíče používají `restrict`, `set null` nebo `cascade` podle životního cyklu domény; obsah se nemaže kaskádově spolu s médiem.

## 4. Veřejné čtení

Anonymní uživatel smí číst pouze:

- aktivní sezony, týmy, soutěže, soupeře, místa, partnerské úrovně a partnery,
- publikované hráče, členy realizačního týmu, články, stránky, galerie a události,
- veřejně označené zápasy a řádky tabulky,
- aktivní globální nastavení a přesměrování,
- objekty z bucketu `club-public`.

Koncepty, archivované záznamy, originály médií, profily administrátorů a audit log nejsou veřejné.

## 5. Matice administrativních oprávnění

| Operace | Super Admin | Content Admin | Sports Admin |
|---|---:|---:|---:|
| Uživatelé, role, capabilities | ano | ne | ne |
| Články, stránky, galerie | ano | ano | pouze čtení |
| Média | ano | ano | pouze čtení |
| Partneři a události | ano | ano | ne |
| Týmy, hráči, staff, zápasy, tabulka | ano | pouze čtení | ano |
| Nastavení, přesměrování | ano | ne | ne |
| Čtení audit logu | ano | ne | ne |

Neaktivní profil nemá žádnou capability bez ohledu na přiřazené role.

## 6. Migrace a ověření

Pořadí migrací je pevné:

1. identity, role a společné typy,
2. sportovní a klubové domény,
3. obsah, partneři a audit,
4. RLS a Storage policies.

Lokální ověření:

```bash
npm run db:start
npm run db:reset
npm run db:lint
npm run db:advisors
npm run db:test
npm run db:stop
```

`supabase/tests/database/` obsahuje pgTAP testy struktury, explicitních Data API grantů, omezení a reálných RLS operací pro všechny schválené role i anonymního návštěvníka.

## 7. Seed data

Vlastník projektu dne 2026-08-31 výslovně schválil publikaci dodané soupisky, vedení klubu a klubových kontaktních údajů. Základní neosobní data zůstávají v `supabase/seed.sql`; potvrzená produkční data jsou v idempotentní migraci `20260831164000_seed_confirmed_club_data.sql`.

- Soupiska obsahuje 36 záznamů a přesně jednoho kapitána, Michala Podroužka.
- Kolize čísla 13 je vyřešena tak, že Jakub Poláček zůstává číslo 13 a Pavel Bílý má číslo 47.
- Dvě vstupní položky `Zdeněk Sameš` s čísly 8 a 22 jsou zachovány jako dva samostatné interní záznamy s jednoznačnými slugy.
- Daniel Kýček je veden současně jako hráč bez aktivního čísla dresu a jako hlavní trenér.
- Prezidentem je Otomar Němeček.
- Aktivní partneři jsou Avej VENDING s.r.o., Obec Sosnová a VT CREATIVE studio.

Zápasy se neseedují bez ověřeného času výkopu; datum ani čas se nesmí domýšlet. Databázové testy osob se spouštějí v transakci a na konci ji vracejí zpět.

## 8. Tajné údaje a prostředí

- `NEXT_PUBLIC_SUPABASE_URL` a `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` mohou být dostupné klientovi.
- `SUPABASE_SECRET_KEY` (`sb_secret_*`) je výhradně serverový secret; nesmí se objevit v klientském bundlu, logu ani repozitáři. Na databázové vrstvě používá privilegovanou roli `service_role` a obchází RLS.
- Registrace je v lokální konfiguraci vypnutá. Administrátory vytváří pouze oprávněný vlastník projektu.
- Produkční migrace se spouštějí řízeně z CI/CD až po připojení schváleného Supabase projektu.

## 9. STOP POINT

F2 lze označit jako dokončenou až po současném splnění těchto podmínek:

1. aplikační Quality Gate je zelená,
2. čistý reset databáze, databázový lint a všechny pgTAP testy jsou zelené,
3. migrace a RLS projdou samostatným review,
4. vlastník připojí cílový Supabase projekt a bezpečně nastaví secrets,
5. seed data budou potvrzena odpovědnou osobou klubu.

Body 3 a 5 byly splněny 2026-08-31. Před uzavřením F2 zbývá nasazení a audit cílového Supabase projektu a finální post-merge CI.

Do splnění STOP POINTU se nezačne implementovat administrační rozhraní.
