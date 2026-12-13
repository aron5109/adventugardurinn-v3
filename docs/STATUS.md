# Staða v3 · 13. desember 2026

Leikurinn er í [opnu geymslunni adventugardurinn-v3](https://github.com/aron5109/adventugardurinn-v3) á greininni `main`. Upprunaverkefnið er óbreytt. Sæktu [HTML-skrána](../demo/gonguprofun.html) og opnaðu hana í vafra til að spila án nettengingar. Fyrir GitHub Pages er sjálfstæða útgáfan á [greininni gh-pages](https://github.com/aron5109/adventugardurinn-v3/tree/gh-pages).

## GitHub Pages

Í [stillingum GitHub Pages](https://github.com/aron5109/adventugardurinn-v3/settings/pages) er birtingin tengd við **Deploy from a branch**, greinina **gh-pages** og möppuna **/ (root)**. [Spila Aðventugarðinn í vafra](https://aron5109.github.io/adventugardurinn-v3/).

Birtingargreinin inniheldur aðeins `index.html`, `404.html`, `LICENSE.txt` og `.nojekyll`. Sjálfstæða leikjaskráin inniheldur keyrslukóða, myndir og hljóð. Allir sem opna síðuna geta sótt skrána. Frumkóði og þróunargögn á `main` eru líka sýnileg almenningi. [Notkunarskilmálar](../LICENSE) fylgja báðum útgáfum.

Við næstu útgáfu þarf að uppfæra `index.html` á `gh-pages` með prófaðri útgáfu af `demo/gonguprofun.html` á `main`. Þetta gerist ekki sjálfkrafa.

## Prófanir

[Sjá niðurstöður 39 heilla sigurvakta og próf á tímamörkum](SPILAPROF.md). Prófanir voru sjálfvirkar. Allar vaktir í skýrslunni voru leiknar í sömu HTML-útgáfu.

- Bæði Gully og Raven geta lokið öllum níu verkefnunum og safnað fimm gullstjörnum í sömu vakt. Einnig er hægt að ljúka vaktinni fyrr.
- Allar 256 leiðir milli staða stóðust árekstrarpróf. Jafn gönguhraði mældist við 30, 60 og 120 uppfærslur á sekúndu. Snerting var prófuð með tveimur fingrum í hermun.
- Afþjappað eintak af útgáfunni með snertiprófum stóðst allar 68 prófunarskrár í einni keyrslu. Sjálfstæða útgáfan virkaði án nets og frumkóðaútgáfan á staðbundnum þjóni.
- Eftir hraðabætur og hljóðstillingar stóðust próf á letri, myndrömmum, uppruna og gátsummum 126 skráa. Vinnuskrá geymir samanburð á hraða.
- Gangan sjálf stóðst 2.120 leiðapróf með `npm run test:routes`. Prófaðar voru 256 leiðir og níu beygjur í fjórum samsetningum á hraða og tíðni fyrir hvora persónu.
- Forgangur tilkynninga, hljóð í símtölum, hljóðmerki í hléi og vistun stillinga stóðust próf á hermdum síma.
- Langtímaprófanir í Chromium nota eðlilega klukku og lyklaborðsatburði. Prófað er á hermdum síma- og tölvuskjám. Eftir er að spila á raunverulegum símum.

### Endurtaka prófanir

Sjá [þróunarleiðbeiningar](../CONTRIBUTING.md) um uppsetningu og skipanir. Gátsumma sjálfstæðu útgáfunnar er SHA-256 `803f2db9d60250f4b34280e54279810199e327426d5d0dc820e2f5abcca59bc0`.

Langtímaprófið styður lyklaborð og snertiskjá. Bæði Gully og Raven luku níu verkefnum með fimm stjörnur í prófi þar sem einungis var notast við snertingu í hermun. Prófið les hnit og stöðu verkefna til að ákveða næstu skref. Tímarnir sýna að hægt er að ljúka vakt. Eftir er að prófa með nýjum leikmönnum sem þekkja ekki garðinn.

## Breytingasaga

Fyrsta breytingin á GitHub geymir upphafsskrá eiganda. Næstu 14 breytingar varðveita sömu skrár og samsvarandi breytingar í afhenta Git-eintakinu. Í skilaboðum hverrar breytingar sýnir `Original-commit` upprunalega auðkennið. [Þróunarleiðbeiningar](../CONTRIBUTING.md) útskýra hvernig á að sækja vinnueintak.

© 2026 Aron Þór Guðmundsson. Allur réttur áskilinn.
