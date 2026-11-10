# T031-DOC-01 — evidence rozhodnutí vlastníka pro sezonu 2026/2027

**Revize 2 · 10. 11. 2026 · REVIEW.** Výchozí `main`
`e1886d44536fc2b614edfdf4f177161bc32d9df6`. Záznam přebírá dříve sdělená
rozhodnutí z potvrzení vlastníka v zadání T031-DOC-01. Datum zápisu označuje
tuto revizi evidence. Revize 2 zapracovává upřesnění vlastníka při review
T029-B-02. Data původních jednotlivých potvrzení nejsou doložena.

## Rozhodnutí a podklady

| Oblast | Sdělení vlastníka | Doložený zdroj | Technické ověření | Chybějící údaj nebo důkaz |
| --- | --- | --- | --- | --- |
| Předseda | Pavel Košík. | Zadání T031-DOC-01. | Mapování a zobrazení neověřeny. | Mapování funkce a ověření zobrazení v projektových datech. |
| Čestný prezident | Otomar Němeček. | Zadání T031-DOC-01, pravopis potvrzený vlastníkem při review T029-B-02. | Shoda jména se záznamem `otomar-nemecek` ověřena v B-02. V DB je vedený v obecné týmové roli `president`. | Schválení zdroje klubové funkce a ověření jejího zobrazení. |
| Veřejné kontakty | Vlastník je potvrdil. | Zadání T031-DOC-01. | Shoda s konkrétní dávkou neověřena. | Přesné hodnoty pro dávku. |
| Soupiska | Vlastník schválil aktuální soupisku. | Zadání T031-DOC-01. | Shoda s konkrétní dávkou neověřena. | Verze nebo hash schválené soupisky a mapování členství. |
| Souhlasy členů | Vlastník deklaroval písemné souhlasy všech členů klubu. | Zadání T031-DOC-01. | Originály souhlasů nebyly nezávisle ověřeny. | Neveřejná evidence rozsahu souhlasů ke konkrétnímu obsahu dávky. |
| Loga partnerů | Vlastník deklaroval oprávnění k použití. | Zadání T031-DOC-01. | Rozsah oprávnění k jednotlivým souborům neověřen. | Vazba konkrétního souboru loga, partnera a odpovídající evidence práv. |
| Zápas s Kravařemi | Datum 5. 9. 2026. | Zadání T031-DOC-01 a dodaný rozpis CSV. | **VERIFIED** shoda data s 5. kolem Sparta Sosnová – FK Kravaře v dodaném CSV. | Oficiální ID a detail FAČR tohoto zápasu. |
| Ověření zápasů | Vlastník již potvrdil ověření zápasů a oficiálních ID. | Zadání T031-DOC-01 dokládá sdělení vlastníka. | CSV obsahuje 26 zápasů a žádný sloupec pro ID nebo zdrojové URL. | **MISSING** seznam konkrétních externích FAČR ID a oficiálních URL po jednotlivých zápasech. |
| Hráčské fotografie | Fotografie dosud nebyly dodány. Používají se zástupné siluety. | Zadání T031-DOC-01. | Stav převzat ze sdělení vlastníka. | Pro pozdější nahrazení siluet jsou potřeba originály, vazby na hráče a evidence práv ke konkrétním fotografiím. |

Písemné souhlasy a osobní doklady patří do neveřejné evidence. Tento záznam
obsahuje pouze deklaraci vlastníka. Schválení konkrétní importní dávky je
samostatný krok s vazbou na její obsah, hash a cílové prostředí.
[T031 plán kontrolovaného importu](T031_CONTROLLED_CONTENT_IMPORT_PLAN.md).

## Evidence zdrojových souborů

Dne 10. 11. 2026 byly načteny místní soubory v `Downloads` a odpovídající
kopie v `deliverables/sources/`. `Get-FileHash -Algorithm SHA256` potvrdil
shodu obou kopií každého souboru se SHA-256 uvedeným vlastníkem.

| Soubor | SHA-256 | Stav |
| --- | --- | --- |
| `Sparta_Sosnova_Rozpis_ChatGPT.csv` | `2d62bd831216ae5075837de47c03679103dcee55ca815f649720e795ddd5b104` | **VERIFIED** totožnost souboru. Vlastnický rozpis. |
| `SPARTA_SOSNOVA_Tabulka_souteze_2026-2027_AUDIT(1).xlsx` | `7fff9722c55e017054a133fcd5147f9f3c2d92a0bff56ea0005a836628b3a5e4` | **VERIFIED** totožnost souboru. Vlastnický tabulkový podklad. |

Ověření hashů dokládá totožnost vstupních souborů. Primární evidence FAČR
pro jednotlivé zápasy a tabulku zůstává otevřená. Zdrojové soubory jsou
uloženy mimo verzovanou dokumentaci.

## Otevřené důkazy pro T031-03

- **Zápasy:** přiřadit každému z 26 řádků oficiální externí ID a detailní URL
  FAČR. Pro přijetí ověřit přiřazení účastníků, termíny a vyplněné výsledky.
- **Tabulka:** dodat originální screenshoty `IMG_4478.jpeg` a `IMG_4479.png`,
  případně ekvivalentní primární export. Potvrdit rekonstruovaný řádek Horní
  Libchavy a přesné časové pásmo snapshotu z 9. 11. 2026 v 07:18. Název
  souboru, hash ani aritmetická shoda tyto důkazy samy neposkytují.
- **Mapování týmů:** doložit převod účastníků sezony a soutěže na interní
  záznamy včetně rezerv, sdružených týmů a aliasů.
- **Mapování partnerů:** svázat potvrzené partnery s jejich interními záznamy
  a konkrétními verzemi log a evidencí práv.

**Stav přijetí dávky — BLOCKED.** Výsledkem T031-DOC-01 je evidence pro owner
review. T030 zůstává offline s `can_apply: false`. Pro přijetí dávky platí
zdrojové, technické a schvalovací brány T031.
