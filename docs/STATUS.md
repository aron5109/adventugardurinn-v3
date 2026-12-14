# Staða v3 · 14. desember 2026

## Stillingar — 14. desember 2026

Val um hreyfingu eldloga og hreindýra hefur verið fjarlægt. Báðar hreyfingar eru alltaf virkar og eldri vistuð gildi eru hunsuð. Aðrar stillingar eru óbreyttar. Sjálfstæða HTML-skráin var endurbyggð og samræmd við frumkóðann. Gömul próf sem vísuðu í rofana voru uppfærð en ekki keyrð.

## Sameinuð útgáfa á GitHub Pages

Nýja grafíkin og leikvirknin úr Gemini `f9b8318` eru komin í V3. Leiðsögn, stýringar og stjörnusöfnun V3 fylgja með. Frumskrár í [prototype](../prototype/) vísa í allar 93 PNG-myndirnar. Smíðaforritið pakkar myndunum með taplausri þjöppun og varðveitir upprunalegu skrárnar.

Endurbygging úr frumskránum skilaði nákvæmlega sömu skrá og [sjálfstæði leikurinn](../demo/gonguprofun.html) á `main` og [útgáfan á GitHub Pages](https://aron5109.github.io/adventugardurinn-v3/). SHA-256 er `ea0c13ee7bf4d275f910d40e4f29722bbf442ea05b2a66ba6c73cfb35cf6f223`.

Í fyrri hraðaðri símahermun virkjaði snerting stundum ekki aðgerðarhnappinn. Orsökin er óstaðfest. Engin ný leikjapróf voru keyrð við birtingu.

Leikurinn er í [opnu geymslunni adventugardurinn-v3](https://github.com/aron5109/adventugardurinn-v3) á greininni `main`. Upprunaverkefnið er óbreytt. Sæktu [HTML-skrána](../demo/gonguprofun.html) og opnaðu hana í vafra til að spila án nettengingar. Fyrir GitHub Pages er sjálfstæða útgáfan á [greininni gh-pages](https://github.com/aron5109/adventugardurinn-v3/tree/gh-pages).

## GitHub Pages

Í [stillingum GitHub Pages](https://github.com/aron5109/adventugardurinn-v3/settings/pages) er birtingin tengd við **Deploy from a branch**, greinina **gh-pages** og möppuna **/ (root)**. [Spila Aðventugarðinn í vafra](https://aron5109.github.io/adventugardurinn-v3/).

Aðalleikurinn er í `index.html`. Skrárnar `404.html`, `LICENSE.txt` og `.nojekyll` fylgja ásamt möppunum `snjovaktin/` og `samanburdur/`. Sjálfstæða leikjaskráin inniheldur keyrslukóða, myndir og hljóð. Allir sem opna síðuna geta sótt skrána. Frumkóði og þróunargögn á `main` eru líka sýnileg almenningi. [Notkunarskilmálar](../LICENSE) fylgja báðum útgáfum.

Við næstu útgáfu þarf að uppfæra `index.html` á `gh-pages` með prófaðri útgáfu af `demo/gonguprofun.html` á `main`. Þetta gerist ekki sjálfkrafa.

## Eldri grafíkuppfærsla í V3

[Samanburður á þremur útgáfum](myndefni-v3.png) sýnir sömu stellingar við sjálfgefinn aðdrátt. Vinstri dálkurinn er úr [gemini-fixes](https://github.com/aron5109/adventugardurinn-gemini-fixes/tree/027166e32b544907b757b3bc638bad9d0024d520), miðdálkurinn úr [fyrstu birtingu v3](https://github.com/aron5109/adventugardurinn-v3/tree/9504969cce108335452708496f3066a130512fa7) og sá hægri úr grafíkuppfærslunni. [Fjórar nærmyndir úr leiknum](gardurinn-v3.png) sýna sömu persónur í umhverfi sínu. Fyrir nærmyndirnar voru myndavél, tími og staðsetning Jólakattarins og Grýlu stillt í prófun.

Teikniföll fyrir hreindýr, Jólaköttinn, snjóboltabörnin, skautafólkið og göngugesti í fyrstu v3 samsvöruðu frumskránum í `gemini-fixes`. Minni aðdráttur í v3 gerði persónurnar 20% minni á skjánum. Nú byrjar leikurinn aftur með 150% aðdrátt nema leikmaður hafi vistað aðra stillingu. Hreindýr og skautafólk hafa fengið nýja hreyfiramma. Á Jólakettinum helst feldurinn heill við stækkun. Andlit barnanna sjást betur undan húfunum. Í atriðinu við Pylsubarinn sést nú lögreglubíllinn úr `src/assets/images/` í upprunageymslunni.

## Prófanir á fyrri útgáfu

Allar 69 prófunarskrárnar stóðust í einni keyrslu með grafíkuppfærslunni. Nýtt myndpróf tók til 80 samsetninga af stellingu, átt og aðdrætti Jólakattarins og 36 hreyfiramma hreindýra. Innihald myndskrár lögreglubílsins í sjálfstæðu útgáfunni samsvaraði frumskránni. Allar 127 gagnaskrár stóðust samanburð við skráðar gátsummur.

### Fyrri útgáfa

[Sjá niðurstöður 39 heilla sigurvakta og próf á tímamörkum](SPILAPROF.md). Þær prófanir voru sjálfvirkar og fóru fram fyrir grafíkuppfærsluna.

- Bæði Gully og Raven geta lokið öllum níu verkefnunum og safnað fimm gullstjörnum í sömu vakt. Einnig er hægt að ljúka vaktinni fyrr.
- Allar 256 leiðir milli staða stóðust árekstrarpróf. Jafn gönguhraði mældist við 30, 60 og 120 uppfærslur á sekúndu. Snerting var prófuð með tveimur fingrum í hermun.
- Afþjappað eintak af útgáfunni með snertiprófum stóðst allar 68 prófunarskrár í einni keyrslu. Sjálfstæða útgáfan virkaði án nets og frumkóðaútgáfan á staðbundnum þjóni.
- Eftir hraðabætur og hljóðstillingar stóðust próf á letri, myndrömmum, uppruna og gátsummum 126 skráa. Vinnuskrá geymir samanburð á hraða.
- Gangan sjálf stóðst 2.120 leiðapróf með `npm run test:routes`. Prófaðar voru 256 leiðir og níu beygjur í fjórum samsetningum á hraða og tíðni fyrir hvora persónu.
- Forgangur tilkynninga, hljóð í símtölum, hljóðmerki í hléi og vistun stillinga stóðust próf á hermdum síma.
- Langtímaprófanir í Chromium nota eðlilega klukku og lyklaborðsatburði. Prófað er á hermdum síma- og tölvuskjám. Eftir er að spila á raunverulegum símum.

## Endurtaka prófanir

Sjá [þróunarleiðbeiningar](../CONTRIBUTING.md) um uppsetningu og skipanir.

Langtímaprófið styður lyklaborð og snertiskjá. Bæði Gully og Raven luku níu verkefnum með fimm stjörnur í prófi þar sem einungis var notast við snertingu í hermun. Prófið les hnit og stöðu verkefna til að ákveða næstu skref. Tímarnir sýna að hægt er að ljúka vakt. Eftir er að prófa með nýjum leikmönnum sem þekkja ekki garðinn.

## Breytingasaga

Fyrsta breytingin á GitHub geymir upphafsskrá eiganda. Næstu 14 breytingar varðveita sömu skrár og samsvarandi breytingar í afhenta Git-eintakinu. Í skilaboðum hverrar breytingar sýnir `Original-commit` upprunalega auðkennið. [Þróunarleiðbeiningar](../CONTRIBUTING.md) útskýra hvernig á að sækja vinnueintak.

© 2026 Aron Þór Guðmundsson. Allur réttur áskilinn.
