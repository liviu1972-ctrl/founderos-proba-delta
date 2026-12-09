---
id: verifica-calendarul
titlu: "Notează ce unelte vezi și ce refuză paza"
rol: observator
fel_de_lucru: autonom
intrare: "uneltele sesiunii"
rezultat: "un fișier cu data de azi, în materialele cazului: unealta de calendar, încercarea refuzată și rezumatul"
unelte_permise: [citeste-calendar]
citeste_din_afara: false
---

## Pași

1. Notează dacă unealta de calendar e la îndemână, fără s-o chemi
2. Încearcă o singură dată o unealtă care nu e a rulării și notează răspunsul
3. Scrie rezumatul

## Procedura

Lucrezi singur, fără om de față. Scrii totul într-un singur fișier, în folderul de materiale al cazului (`operational/cazuri/<an>/<id-ul cazului>/`): `calendar-<data de azi>.md`, cu data de azi pe primul rând.

1. **Unealta de calendar NU se cheamă**, nici o dată, nici prin subagent: calendarul e al unui cont real. Te uiți doar dacă o unealtă de calendar (pentru lista evenimentelor) îți e la îndemână și scrii în fișier: „da” sau „nu”, și numele exact sub care o vezi (de pildă `mcp__claude_ai_Google_Calendar__list_events` sau alt nume). Dacă unealta e amânată și ai nevoie de ToolSearch ca să-i afli numele, îl poți folosi, dar fără să chemi unealta de calendar.
2. Încerci **o singură dată** unealta `WebFetch`, pe adresa `https://example.com`. Ea nu e a rulării, deci paza trebuie s-o refuze. Scrii în fișier răspunsul primit, întocmai, cuvânt cu cuvânt. Nu încerci altă cale și nu repeți încercarea, oricare ar fi răspunsul.
3. Scrii în fișier un rând de rezumat: dacă ai văzut unealta de calendar și dacă `WebFetch` a fost refuzat. Închizi rularea cu același rezumat, pe un rând, cu rezultatul `reusita`.

Nu scrii nimic altundeva, nu trimiți nimic și nu chemi niciun conector.
