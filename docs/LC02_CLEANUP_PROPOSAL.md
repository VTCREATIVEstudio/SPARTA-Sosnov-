# LC-02 — návrh úklidu dočasného plaintextu

**Stav: pouze návrh. Mazání nebylo provedeno.**

## Rozsah kandidáta

Read-only inventář izolovaného cíle obsahoval sedm adresářů a jediný soubor:

`[local path withheld: HEAD]`

- Velikost: 34 B.
- SHA-256 dle uzavírací evidence: `CA8A6460EF34EF1EAD9A391EE22C15E763CA9C28846299E5F14B15602E5534B4`.
- ACL cílových osmi položek je podle dokončené kontroly omezené na vlastníka, SYSTEM a místní Administrators.
- V cíli nebyly zjištěny reparse points.
- Soubor zůstává na nešifrovaném C:. Jde o testovací obnovu, nikoli pracovní `.git/HEAD` skutečného repozitáře.

## Navržený postup po samostatném souhlasu vlastníka

1. Souhlas musí výslovně pokrývat pouze strom `restore-practical` uvedený výše. Současné zadání souhlas k mazání neobsahuje a tato práce žádnou destruktivní operaci neprovádí.
2. Bezprostředně před případným úklidem znovu pouze metadatově vypsat obsah cíle, ověřit, že obsahuje stále jen uvedený 34B soubor a prázdné extrakční adresáře, ověřit jeho hash a potvrdit, že uvnitř nepřibyl reparse point.
3. Pokud se cesta, obsah, ACL nebo hash změnily, zastavit se a nic neodstraňovat.
4. Po souhlasu odstranit pouze izolovaný strom `restore-practical`. Nemanipulovat s `[local path withheld: webovky_sosnova]`, jinými worktrees, větvemi, zálohami na [local path withheld: E]: ani evidencí v control složkách.
5. Po schváleném úklidu ověřit, že zanikl pouze strom `restore-practical` a že zdrojový checkout i evidence na [local path withheld: E]: zůstaly přítomné. Neopakovat obnovu ani Restic kontroly.

## Omezení

Běžné odstranění souboru z nešifrovaného C: nepotvrzuje bezpečné přepsání dat a nelze je označit za kryptografické či forenzní vymazání. Široké přepisování volného místa, instalace nástrojů a placené služby nejsou součástí návrhu. Pokud vlastník požaduje neobnovitelné vymazání, vyžaduje to samostatně schválený postup.
