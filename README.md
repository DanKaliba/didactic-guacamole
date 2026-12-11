# Vánoční strop

Generované 8bit vánoční pozadí na promítání na strop. Hýbe se podle rytmu hudby
z YouTube playlistu.

Téma české Vánoce: uprostřed se střídá rozkrojené jablko, perníkové srdce a betlém s hvězdou;
plují perníčky, visí jmelí, z kadidel stoupá purpura, na nástupy vyletují noty z Rybovky,
přes strop občas přeplavou kapři, přeletí Ježíškovo světýlko se zvonečkem, projdou Tři králové
nebo proletí řízky; plují lodičky ze skořápek se svíčkami, obloukem letí hozený střevíc
a občas se lije olovo (kapka ztuhne v náhodný tvar). Uprostřed je i vánočka. Prskavky na silné doby, girlanda bliká do rytmu.
V tichu se doby nepočítají a scéna se uklidní (žádné pulzování ani záblesky).

## Spuštění

```
python tools/server.py
```

Pak otevřít http://localhost:8000 v Chromu. Ze souboru (file://) nejde YouTube ani mikrofon.

## Jak to funguje

1. Do pole vložit odkaz na YouTube playlist (nebo video) a dát **Přehrát**.
2. Vybrat, odkud se bere rytmus:
   - **Mikrofon**: notebook poslouchá reproduktory v místnosti.
   - **Zvuk záložky**: Chrome nabídne sdílení této záložky, je potřeba zaškrtnout sdílení zvuku.
   - **Demo**: vymyšlený rytmus. Tempo jde naťukat klávesou T.

Ke zvuku vloženého YouTube přehrávače se stránka přímo nedostane (běží z jiné domény),
proto ty dvě cesty.

Klávesy: **H** skrýt panel, **F** celá obrazovka, **O** formát (celé okno / 1:1), **T** ťukat tempo, **N** další skladba,
**mezerník** pauza.

## Soubory

- `js/zvuk.js`: zdroje zvuku, nástupy, odhad tempa, takt
- `js/scena.js`: kreslení, sprity jsou přímo v kódu jako řádky znaků
- `js/prehravac.js`: YouTube IFrame API
- `js/main.js`: panel, klávesy, smyčka; `?test=3` odsimuluje 3 s dema a zastaví se,
  `&motiv=0..6` (jablko, srdce, betlém, vánočka, polévka, talíř, stromek), `&prelet=kapri|jezisek|kralove|kolednici|divoci|andel|bezkar|rizky|lodicky|strevic|cukrovi`,
  `&olovo`, `&panel`, `&ctverec` (formát 1:1), `&sneh=0..63` (sněhulák od dané doby).
  Demo má každých 64 dob 8 dob ticha (`?test=30` ho ukáže).
