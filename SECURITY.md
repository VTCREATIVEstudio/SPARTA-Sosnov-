# Bezpečnost projektu SPARTA Sosnová

## Soukromé hlášení zranitelností

Zranitelnost, citlivé údaje ani postup zneužití nevkládejte do veřejného issue,
PR nebo komentáře. Pokud je v repozitáři dostupné soukromé hlášení přes
**Security → Report a vulnerability**, použijte je. Pokud dostupné není,
kontaktujte vlastníka projektu již známým soukromým kanálem a domluvte bezpečné
předání. Kontaktní údaje zde nejsou stanoveny.

Uveďte dotčenou verzi nebo SHA, dopad, podmínky reprodukce a minimální důkaz
bez skutečných osobních údajů, klíčů nebo produkčních dat. Při podezření na únik
neposílejte hodnotu klíče a upozorněte vlastníka soukromě kvůli revokaci a rotaci.

## Bezpečnostní hranice

- Veřejný web smí číst pouze publikovaná a schválená data. Administrace vyžaduje
  platnou session a odpovídající capability ověřenou na serveru. Skrytí prvku
  v UI neposkytuje oprávnění.
- PostgreSQL grants, RLS a Storage policies tvoří další hranici přístupu.
  Kontrolujte oprávnění tabulek, sloupců a RPC včetně dědičnosti rolí.
  Změny rolí nesmějí umožnit eskalaci oprávnění.
- Serverové klíče uchovávejte mimo klientský kód, proměnné `NEXT_PUBLIC_*`,
  repozitář a logy. Veřejný publishable klíč není privilegovaný. Kontrolujte
  také chybové výstupy a sestavené klientské balíčky.
- Originály médií patří do chráněného úložiště. Zveřejňujte pouze schválené
  varianty s vyřešenými právy a bezpečnými metadaty. Při revokaci ověřte
  přístup ke Storage i chování cache.
- Migrace musí zachovat omezení, vztahy a nejmenší potřebná oprávnění.
  Ověřujte je izolovaně včetně RLS a rollbacku. Produkční migrace vyžadují
  samostatné schválení vlastníka a ověřené podklady pro obnovu.
- Zálohu a obnovu posuzujte pro databázi, Auth a Storage včetně souborů.
  Rozlišujte syntetický test, lokální obnovu a produkční důkaz. Release a
  deployment podléhají samostatným schválením a existujícím CI kontrolám.

## Autoritativní podklady

- [Technická architektura](TECHNICAL_ARCHITECTURE.md)
- [Pravidla Code Review](AGENTS.md#code-review-rules)
- [Rozhodnutí o závislostech](docs/DEPENDENCY_DECISIONS.md)
- [Databázové bezpečnostní kontroly T031-SEC-04](docs/T031_SEC_04_CONSOLIDATED_DATABASE_SECURITY.md)
- [Postup zálohy](docs/T031_REMOTE_BACKUP_RUNBOOK.md) a
  [syntetické obnovy](docs/T031_RECOVERY_GITHUB_ACTIONS.md)
- [Stav release gates](docs/MASTER_04_RELEASE_READINESS.md)

Stav historických dokumentů platí pro uvedený rozsah a SHA. Úspěšné CI samo
o sobě neschvaluje merge, migraci ani produkční vydání.
