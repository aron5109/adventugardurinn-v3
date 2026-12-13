# Staða v3 · 13. desember 2026

## Sérprufa á greininni `profun-snjovaktin`

[Spila v3 með myndefni Snjóvaktarinnar](https://aron5109.github.io/adventugardurinn-v3/snjovaktin/) · [Skoða hreyfingar](https://aron5109.github.io/adventugardurinn-v3/samanburdur/) · [Sjá samanburð og forsendur](MYNDPROF.md)

Sérprufan endurheimtir teikningar, innri upplausn leikflatar og upphaflegan kvarða úr `gemini-fixes` við `027166e`. Myndavél og leikreglur eru áfram úr v3. Aðalleikur og sérprufa halda hvor sínum stillingum og metum. Hægt er að sækja [sjálfstæðu sérprufuna](../demo/gonguprofun.html) til að spila án nets. SHA-256 hennar er `fa75650c26509946ef1534828ad06356fa0e9f3fbdfff35bf9543b7e0d045113`.

Öll 1.138 myndsýnin pössuðu við viðmiðið. Aðdráttur og upplausn stóðust samanburð á fjórum skjástærðum. Öll 70 prófasöfnin stóðust í einni keyrslu, þar á meðal vaktir Gully og Raven og próf samanburðarsíðunnar á fimm skjábreiddum. Prófanir fóru fram í Chromium með hermdum skjástærðum. Langtímapróf og próf á raunverulegum símum voru ekki hluti af þessari umferð.

## GitHub Pages

[Birtingargreinin](https://github.com/aron5109/adventugardurinn-v3/tree/gh-pages) hefur tvær viðbótarslóðir. `snjovaktin/index.html` er leikjaskrá sérprufunnar og `samanburdur/index.html` er sjálfstæða samanburðarsíðan. Rótin geymir áfram [aðalleikinn](https://aron5109.github.io/adventugardurinn-v3/), villusíðuna og skilmálana. Vefurinn er öllum opinn og hægt að sækja birtar skrár. [Notkunarskilmálar](../LICENSE) fylgja útgáfunum.

## Aðalgreinin við `fbe4371` til samanburðar

[Samanburður á þremur útgáfum](myndefni-v3.png) sýnir sömu stellingar við sjálfgefinn aðdrátt. Vinstri dálkurinn er úr [gemini-fixes](https://github.com/aron5109/adventugardurinn-gemini-fixes/tree/027166e32b544907b757b3bc638bad9d0024d520), miðdálkurinn úr [fyrstu birtingu v3](https://github.com/aron5109/adventugardurinn-v3/tree/9504969cce108335452708496f3066a130512fa7) og sá hægri úr grafíkuppfærslunni. [Fjórar nærmyndir úr leiknum](gardurinn-v3.png) sýna sömu persónur í umhverfi sínu. Fyrir nærmyndirnar voru myndavél, tími og staðsetning Jólakattarins og Grýlu stillt í prófun.

Teikniföll fyrir hreindýr, Jólaköttinn, snjóboltabörnin, skautafólkið og göngugesti í fyrstu v3 samsvöruðu frumskránum í `gemini-fixes`. Í fyrstu v3 fór sjálfgefinn aðdráttur úr 150% í 120%. Önnur innri upplausn breytti líka stærð persónanna á skjánum. Aðalútgáfan við `fbe4371` byrjar aftur með 150% aðdrátt nema leikmaður hafi vistað aðra stillingu. Hreindýr og skautafólk hafa fengið nýja hreyfiramma. Á Jólakettinum helst feldurinn heill við stækkun. Andlit barnanna sjást betur undan húfunum. Í atriðinu við Pylsubarinn sést nú lögreglubíllinn úr `src/assets/images/` í upprunageymslunni.

### Prófanir á aðalgreininni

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

Sjá [þróunarleiðbeiningar](../CONTRIBUTING.md) um uppsetningu og skipanir. Gátsumma sjálfstæðu aðalútgáfunnar við `fbe4371` er SHA-256 `9e1aa9515c64fe71605a506cd3c607ed189172b9c24284465e82d8046ba7a01f`.

Langtímaprófið styður lyklaborð og snertiskjá. Bæði Gully og Raven luku níu verkefnum með fimm stjörnur í prófi þar sem einungis var notast við snertingu í hermun. Prófið les hnit og stöðu verkefna til að ákveða næstu skref. Tímarnir sýna að hægt er að ljúka vakt. Eftir er að prófa með nýjum leikmönnum sem þekkja ekki garðinn.

## Breytingasaga

Fyrsta breytingin á GitHub geymir upphafsskrá eiganda. Næstu 14 breytingar varðveita sömu skrár og samsvarandi breytingar í afhenta Git-eintakinu. Í skilaboðum hverrar breytingar sýnir `Original-commit` upprunalega auðkennið. [Þróunarleiðbeiningar](../CONTRIBUTING.md) útskýra hvernig á að sækja vinnueintak.

© 2026 Aron Þór Guðmundsson. Allur réttur áskilinn.
