# SPARTA SOSNOVÁ — QA CHECKLIST

## Kvalita kódu
- [ ] TypeScript prochází
- [ ] ESLint prochází
- [ ] formátování prochází
- [ ] nebyla přidána nepotřebná závislost
- [ ] nebyly změněny nesouvisející soubory

## Funkční testy
- [ ] unit testy
- [ ] component testy
- [ ] E2E testy podle potřeby
- [ ] regresní kontrola

## Uživatelské rozhraní
- [ ] mobil
- [ ] tablet
- [ ] desktop
- [ ] accessibility
- [ ] soulad s Design System
- [ ] soulad s Brand Guidelines

## Bezpečnost
- [ ] kontrola secrets
- [ ] audit závislostí
- [ ] environment variables
- [ ] autentizace
- [ ] autorizace
- [ ] serverové capability kontroly
- [ ] RLS při změnách databáze
- [ ] validace vstupů

## Data
- [ ] jeden zdroj pravdy
- [ ] omezení
- [ ] indexy podle potřeby
- [ ] migrace zkontrolovány
- [ ] respektována pravidla historie/archivace

## Produkce
- [ ] production build
- [ ] environment variables
- [ ] výkon
- [ ] SEO
- [ ] monitoring
- [ ] připravenost nasazení

## Akceptace
- [ ] acceptance criteria splněna
- [ ] dokumentace aktualizována
- [ ] CURRENT_STATE aktualizován
- [ ] review schválen
- [ ] dodržen příslušný STOP POINT
