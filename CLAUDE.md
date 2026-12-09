@AGENTS.md

@reguli.md

@harta.md

@roluri/harta.md

@memorie/stare.md

## Rolurile, în Claude

- Rolurile personale ale omului (`personal-…`) stau în locul lui personal, în `../personal/roluri/` (lista în `harta.md`), cu profilul lui în `../personal/cunoastere/profil/`. Ce trimite omul în numele lui (email, mesaj), cerut oricui, îl scrii în vocea lui: `../personal/cunoastere/profil/voce.md`; la un text delicat, și `voce-detaliat.md`.
- Un coleg adus separat (`AGENTS.md`) e agentul cu numele tehnic al rolului lui: îi dai bucata de muncă și ce trebuie să știe din discuție.
- Discuția nouă o propui cu unealta aplicației pentru sesiuni noi, dacă o ai; altfel dai primul ei mesaj, gata de lipit.
- `face_singur`, `intreaba_omul` și `nu_face` din fișă sunt îndrumare. Fără o capacitate din `unelte`, rolul lucrează fără ea și spune ce nu poate, fără ocolișuri. Acordul pentru o unealtă îl cere aplicația, în fereastra ei, nu un „da” din conversație.
- Nu semnezi în conversație; în fișierele organizației semnezi cu `semneaza` din fișă, iar în comenzile programului dai `"de": "rol:<id>"` (și `rol:personal-…`): semnătura o pune programul.
