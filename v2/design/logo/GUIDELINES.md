# Pulpit — logo

**Znak „Horyzont”:** słońce nowego dnia nad blatem, rozdzielone linią horyzontu.

## Pliki (`kit/`)
| Plik | Do czego |
|---|---|
| `pulpit-symbol.svg` | znak na jasnym tle (kolor) |
| `pulpit-symbol-reversed.svg` | znak na ciemnym tle |
| `pulpit-symbol-black.svg` / `-white.svg` | wersje jednokolorowe |
| `pulpit-symbol-small.svg` | wersja na małe rozmiary (≤ 48 px): większe koło, dwa razy szersza szczelina |
| `pulpit-lockup.svg` / `-reversed.svg` | znak + napis „Pulpit” (Geist Medium zamieniony na krzywe, tracking −3 %) |
| `icon-tile.svg`, `apple-touch.svg`, `maskable.svg`, `favicon.svg` | źródła ikon apki (w `v2/public/`) |

Wszystko generuje `build_kit.py` (`python3 build_kit.py <geist.woff2>`, wymaga `fonttools brotli`). PNG ikon renderuje `node render_icons.cjs` (Playwright).

## Kolory
| | HEX | Użycie |
|---|---|---|
| Słońce | `#E2B72C` | górna część znaku na jasnym tle |
| Słońce jasne | `#F3CF52` | górna część na ciemnym tle |
| Grafit | `#1E1E1C` | blat, napis, tło ikon |
| Krem | `#F3F1EA` | blat na ciemnym tle, tło apki |

## Zasady
- Pole ochronne: wysokość szczeliny ×3 wokół znaku.
- Minimalny rozmiar: 24 px wersja główna, poniżej tylko `pulpit-symbol-small.svg`.
- Szczelina zawsze pozioma i zawsze poniżej środka koła; słońce zawsze na górze.
- Nie zmieniaj proporcji, nie obracaj, nie dodawaj cieni ani gradientów, nie zamieniaj kolorów miejscami.
- Zastrzeżenie: nie robiłem sprawdzenia znaków towarowych; przed komercyjnym użyciem warto je zrobić.
