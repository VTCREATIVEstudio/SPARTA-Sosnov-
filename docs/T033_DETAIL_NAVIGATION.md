# T033-UI-01 — aktivní sekce na detailu novinky a galerie

**Datum:** 24. 10. 2026. **Stav:** REVIEW. Řeší nález T033-016 (P3).
T029 a jeho nezávislé obsahové, recovery a release gates zůstávají BLOCKED.

## Problém a změna

Hlavní navigace rozpoznávala nadřazenou sekci na detailu zápasu, týmu nebo
hráče, ale nikoli na `/novinky/[slug]` a `/galerie/[slug]`. Jejich odkazy
proto neměly aktivní styl ani `aria-current="page"`.

Jedna explicitní sada detailních sekcí nyní zahrnuje také novinky a galerie.
Prefix musí obsahovat oddělovač `/`, takže `/novinky-jine/detail` neoznačí
Novinky. Přesná shoda, explicitní `current` a vyloučení hash odkazů zůstávají
zachované. Jde o opravu orientace v existující navigaci bez redesignu.

## Ověření

- Komponentová sada: 14/14 PASS, včetně právě jednoho aktivního odkazu,
  podobných prefixů, původních sekcí a návratu focusu po Escape.
- Kompletní Vitest: 357 PASS / 6 SKIP; DB integrační sada bez credentials
  se nespouští. Tyto počty nejsou důkazem vzdálené konektivity.
- T026 news a T027 gallery fixture E2E: každá sada 4/4 PASS, včetně
  aktivní sekce na skutečně vykresleném publikovaném detailu, canonical,
  strukturovaných dat a 320px seznamu.
- Foundation E2E: 8/8 PASS; klávesnice, mobilní menu, reduced motion a
  šířky 320/390/768/1440 px.
- Skutečný Preview build a navazující origin/noindex E2E: 2/2 PASS.
- Lint, TypeScript, cílený formát a secret scan PASS.

Browserové fixture používají pouze existující lokální HTTP simulátor na
loopbacku a syntetický veřejný klíč. Žádný vzdálený DB/Storage zápis,
publikace obsahu, změna hosted secrets nebo nová závislost.

Před merge se ověřuje CI na přesném PR HEAD; po merge samostatně CI na
přesném `main` SHA. Historické QA worktree a původní pracovní adresář
zůstávají zachované.
