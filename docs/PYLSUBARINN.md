# Pylsubarinn — innra göngusvæði og matarpása

Pylsubarinn er gagnvirk bygging á stað 16. Gullý og Raven geta farið inn, gengið að borðinu og farið út aftur. Raven kaupir pylsu; Gullý hafnar henni og vill frekar sykurpúða. Bæði geta keypt kaffi.

## Það sem spilarinn sér

Ytra byrðið hefur opinn inngang, snjó á þakinu og hlýja glugga. Það er teiknað fyrir sama 170° snúning og 40° halla og garðurinn. Inngangspunkturinn fylgir sýnilegum þröskuldi.

Innandyra sést afgreiðsluborð, starfsmaður, pylsuvél, myndrænn matseðill og drykkjaskápur. Autt gólfið fyrir framan borðið er göngusvæði. Veggir og borðið stöðva göngu. Dyrnar eru neðst í miðju rýminu.

Við afgreiðsluna birtist **„Má bjóða þér pylsu?“**. E eða aðgerðarhnappurinn opnar matseðilinn:

| Vara | Verð |
| --- | ---: |
| Pylsa með öllu | 750 kr. |
| Pylsa með tómatsósu | 750 kr. |

**Kaupa pylsu** staðfestir valið; **Hætta við** lokar án kostnaðar. Borðunarhreyfing sýnir pylsuna færast að munni og hverfa í bitum. Orkan hækkar þegar hreyfingunni lýkur.

## Gildi í þessari prófun

| Stilling | Gildi |
| --- | --- |
| Upphafsveski | 1.500 kr. við nýja tilraun/vakt |
| Verð hvorrar pylsu | 750 kr. |
| Borðun | 2 sekúndur af virkum leiktíma |
| Endurheimt | Allt að 25 orkustig; aldrei yfir hámark persónunnar |
| Hámarksorka Gully / Raven | 60 / 80 |

Verð og vöruheiti koma úr ósk notandans. Upphafsveski, tveggja sekúndna borðun og 25 orkustig eru fyrstu stilligildi til spilaprófunar. Engar raunverulegar greiðslur eiga sér stað. Kerfið heldur ekki utan um hungur eða þorsta enn.

## Staða, hlé og endurræsing

- Kaup krefjast þess að persónan sé inni og við borðið, hafi nægan pening og vanti orku.
- Peningur er tekinn einu sinni við staðfestingu. Á meðan borðað er er ekki hægt að ganga, fara út eða kaupa aftur. Orka kemur einu sinni við lok borðunar.
- Hætta við, full orka og of lítill peningur breyta hvorki veski né orku.
- Kort, stillingar, matseðill og falinn vafraflipi gera hlé. Leiktími stýrir borðuninni.
- Innri staðsetning er aðskilin frá hnitum á aðalkortinu. Kortið sýnir enn garðinn og staðsetninguna við pylsubarinn.
- Ólokið erindi Raven heldur áfram meðan spilarinn gengur inni. Útganga endurstillir ekki garðinn.
- Útganga skilar persónunni á göngufæran stað fyrir framan dyrnar. Vörn kemur í veg fyrir að hún sé strax dregin aftur inn.
- Endurræsing eða nýtt persónuval hreinsar innra rýmið og kaupstöðu og byrjar aftur með 1.500 kr. Veski er ekki vistað milli endurhleðsla.

## Skrár og prófun

Staða og reglur: `prototype/park/hotdog.js`. Teikning og tenging við viðmót: `prototype/park/gardur.js`, `gardur.css` og `prototype/gardur.html`. Uppruni mynda og myndlýsingar: [PYLSUBAR-MYNDEFNI.md](PYLSUBAR-MYNDEFNI.md).

`tools/check_hotdog_logic.cjs` prófar reglur og árekstrasvæði. `tools/check_hotdog.cjs` prófar göngu, inngang, afgreiðslu, kaup, hlé, útgöngu og viðmót í vafra. [CONTRIBUTING.md](../CONTRIBUTING.md) geymir skipanirnar; [STATUS.md](STATUS.md) geymir raunverulega staðfestingar- og birtingarstöðu.

## Útlit í birtum leik

[Byggingin og inngangurinn](qa/hotdog-2026-12-03/exterior.png) · [Innra rýmið](qa/hotdog-2026-12-03/interior.png) · [Matseðillinn](qa/hotdog-2026-12-03/menu.png) · [Eldri prufa: borðað inni](qa/hotdog-2026-12-03/eating.png). Þessar skjámyndir voru teknar á raunverulegri GitHub Pages-vefslóð eftir birtingu.

## Nýjasta sérprufan

Kaffi kostar 750 kr. eins og pylsa og minnkar þorsta en gefur ekki orku eins og matur. Kakókofinn notar sama veski. Afgreiðslumanneskjan kveður með talblöðru við borðið. Nýrri vafrapróf: `tools/check_coffee_browser.cjs` og `tools/check_cashier_browser.cjs`. Skjámyndir að ofan eru úr eldri útgáfu.
