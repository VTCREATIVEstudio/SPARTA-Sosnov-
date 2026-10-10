# T029 — obsah pro první veřejné vydání

**Stav:** příprava / BLOCKED. Tento postup nevkládá data ani neschvaluje produkční zápis.

Vlastník zvolil dvě vydání: nejprve veřejné MVP, poté plný CMS. Před prvním
vydáním může pověřený technický správce kontrolovaně vložit schválený obsah;
admin a zpravodaj dodají články a fotografie. Zápasové údaje se ověřují na
oficiálním `www.fotbal.cz`. Automatické napojení, scraping a nový sportovní API
kontrakt nejsou pro tento krok schválené.

Ověřený výchozí zdroj k 10. 10. 2026: [karta klubu Sparta Sosnová](https://www.fotbal.cz/souteze/club/club/6cf4a5cc-3cf9-4fe9-95b1-847499d37297)
a [rozpis soutěže 2026 A1A MACRON 8. liga – Českolipská](https://www.fotbal.cz/souteze/turnaje/zapas/fd1bb506-89b7-41ce-a984-e1865d4fd6f5).
Na stránce rozpisu je tým Sparta Sosnová i číslo utkání u jednotlivých
zápasů. Soutěž, ročník a konkrétní utkání se musí při příjmu každého záznamu
znovu ověřit; tento odkaz sám o sobě není schválenou dávkou k importu.

## Příjem podkladů

- Každý zápas: přesná URL z `fotbal.cz`, identifikátor utkání, soutěž/ročník,
  domácí a hostující strana, místo, termín včetně časového pásma, stav,
  případný oficiální výsledek a čas posledního ověření. Neznámý nebo sporný
  údaj zůstane nevložený; před publikací se znovu ověří změny termínu.
- Každý článek: text dodaný adminem nebo zpravodajem, autor/schvalovatel,
  datum schválení, kategorie, odkazy na související ověřené entity a publikační
  stav. Použije se existující validovaný kontrakt těla článku.
- Každá fotografie: původní soubor, zdroj, oprávnění k publikaci, osoby a
  případná omezení, popisek a významový alternativní text. Originál patří do
  privátního `club-originals`; veřejně se vydá jen schválená optimalizovaná
  varianta bez zbytečných polohových metadat.
- Každá galerie: schválený název, popis, pořadí a cover ze schválených médií.
  Vazba článek–galerie a prohlížeč fotografií patří až do druhé etapy.

## Kontrolovaný import před CMS

První technickou část přípravy zajišťuje offline nástroj T030:
`npm run content:plan`. [Návod a meze nástroje](T030_CONTENT_INTAKE_PLANNER.md)
popisují dávku, snímek a validační report. Tento nástroj neprovádí import,
upload ani automatické ověření práv; následující proces zůstává závazný.

1. Pověřená osoba předá podklady a schválení mimo repozitář. V repozitáři ani
   CI artefaktech se neukládají produkční privátní fotografie, osobní podklady
   nebo přístupové klíče.
2. Technický správce namapuje dodaná data na existující sezonu, týmovou sezonu,
   soutěžní edici, soupeře, zápasy, články, `media_assets`, galerie a Storage.
   Stabilní externí ID zápasu a slugs použije k detekci duplicit; neodvozuje
   tabulku ani statistiky ze zápasů.
3. Import nejprve proběhne jako dry-run v izolovaném neprodukčním prostředí.
   Protokol ukáže nové, změněné a odmítnuté záznamy, chybějící relace a
   konflikt termínu nebo výsledku. Klub tento konkrétní protokol a preview
   schválí. Bez tohoto kroku se do produkce nepokračuje.
4. Před produkčním zápisem se ověří přesný projekt, historie migrací, záloha,
   provádějící osoba a schválený vstup. Import je řízený, opakovatelný a
   zaznamená počty i identifikátory; žádné ad hoc doplnění obsahu do UI kódu.
5. Po vložení se ověří veřejné čtení a zamítnuté přístupy, skutečný objekt v
   `club-public`, článek, galerii a zápas na preview/produkční URL, metadata,
   mobilní zobrazení, odkazy a stav prázdných sekcí. Rozdíl proti schválenému
   protokolu znamená zastavení publikace a vyhodnocení nápravy.

Dokud nejsou dodané a schválené neprázdné podklady pro zápasy, články a
galerie s reálným veřejným médiem, obsahová část F4-02 a T029 zůstává BLOCKED.
Po zprovoznění CMS převezmou běžné publikování admin a zpravodaj podle svých
rolí; tento jednorázový postup se pro běžnou redakční práci nepoužívá.
