# Fortezza Europa 1943 · Fortress Europe 1943

Un gioco cooperativo nello stile di **Pandemic**, ambientato nel 1943, giocabile nel browser su computer, tablet e telefono. Non serve nessuna installazione: sono solo file HTML, CSS e JavaScript.

*A cooperative game in the style of Pandemic, set in 1943. Italian and English.*

## Come si gioca
1. **Scegli lo schieramento.**
   - **Alleati:** sbarca, avanza e *consolida* gli obiettivi (capitale compresa) prima che finisca il mazzo, cioè prima della fine del 1943.
   - **Asse:** difendi le coste e tieni la capitale finché il mazzo non si esaurisce, oppure ricaccia in mare gli Alleati.
2. **Scegli lo scenario.**
   - **Italia 1943:** Sicilia, Stretto di Messina, Salerno, Anzio, Roma.
   - **Francia 1943:** ipotesi storica con lo sbarco in Normandia anticipato di un anno, verso Parigi e Anversa.
3. **Imposta la partita:** quattro livelli di difficoltà (Recluta, Veterano, Eroico, Leggenda) e da 1 a 4 comandanti a turni, con ruoli casuali o scelti.

## Cosa c'è
- **Insegne per ogni città conquistata.** Ogni città mostra l'insegna di chi la controlla: Balkenkreuz tedesca, coccarda italiana, stella USA, coccarda britannica, foglia d'acero canadese, croce di Lorena della Francia Libera. Quando una città cambia mano, l'insegna si gira con un'animazione.
- **Ferrovie come in Pandemic Iberia.** Le posi tu e ci viaggi in treno; uno sfondamento nemico le taglia.
- **Quartier generali, rinforzi, navi da porto a porto e dadi di battaglia 3D.**
- **Il nemico non ha un giocatore.** Avanza con un mazzo di carte lungo linee di rifornimento visibili sulla mappa. Le carte *Contrattacco* (o *Sbarco* se giochi l'Asse) fanno salire il tasso nemico.
- **6 ruoli per schieramento**, ognuno con il proprio potere: corazzati, genio, paracadutisti, marina, logistica, Resistenza o controspionaggio.
- **9 carte evento** per schieramento.
- **Altro:** salvataggio automatico, statistiche per scenario, effetti sonori sintetizzati, italiano e inglese.

## Pubblicare con GitHub Pages
Vai in **Settings → Pages**, alla voce "Build and deployment". Scegli **Deploy from a branch**, il ramo `main` e la cartella `/ (root)`. Dopo un minuto il gioco è online su `https://<utente>.github.io/Pandemic-WWII/`.

## File
| File | Contenuto |
|---|---|
| `index.html` | Pagina e insegne in SVG |
| `style.css` | Stile e animazioni |
| `land.js` | Coste e confini (Natural Earth, pubblico dominio) proiettati sulle due mappe |
| `data.js` | Città, strade, ferrovie, forze nemiche e linee di avanzata, ruoli, eventi, livelli |
| `game.js` | Motore delle regole (logica pura, gira anche in Node) |
| `i18n.js` | Testi in italiano e inglese |
| `ui.js` | Mappa, interazione, animazioni, suoni |
| `tools/` | Generatore delle coste e bot di simulazione usato per il bilanciamento |

Progetto amatoriale non ufficiale ispirato a *Pandemic* (Matt Leacock, Z-Man Games), senza alcuna affiliazione. Le insegne sono i contrassegni militari dell'epoca e servono solo a indicare chi controlla ogni città.
