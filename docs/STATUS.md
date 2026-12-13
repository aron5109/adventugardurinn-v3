# Staða v3 · 13. desember 2026

Leikurinn er sjálfstætt Git-verkefni á greininni `main`. Upprunaverkefnið er óbreytt. Spila má beint úr [HTML-skránni](../demo/gonguprofun.html). Engin birting hefur farið fram á GitHub eða opnum vef.

## Prófanir

- Bæði Gully og Raven geta lokið öllum níu verkefnunum og safnað fimm gullstjörnum í sömu vakt. Einnig er hægt að ljúka vaktinni fyrr.
- Allar 256 leiðir milli staða stóðust árekstrarpróf. Jafn gönguhraði mældist við 30, 60 og 120 uppfærslur á sekúndu. Snerting var prófuð með tveimur fingrum í hermun.
- Útgáfa sem innihélt leiðsögn og met stóðst allar 66 prófunarskrár. Sjálfstæða útgáfan virkaði án nets og frumkóðaútgáfan á staðbundnum þjóni.
- Eftir hraðabætur og hljóðstillingar stóðust próf á letri, myndrömmum, uppruna og gátsummum 126 skráa. Vinnuskrá geymir samanburð á hraða.
- Gangan sjálf stóðst 2.120 leiðapróf með `npm run test:routes`. Prófaðar voru 256 leiðir og níu beygjur í fjórum samsetningum á hraða og tíðni fyrir hvora persónu.
- Forgangur tilkynninga, hljóð í símtölum, hljóðmerki í hléi og vistun stillinga stóðust próf á hermdum síma.
- Langtímaprófanir í Chromium nota eðlilega klukku og lyklaborðsatburði. Prófað er á hermdum síma- og tölvuskjám. Staðfest í rauntíma að Raven kemst fram hjá horninu á hreindýragerðinu. Eftir er að spila á raunverulegum símum.

## Einkageymsla

GitHub CLI gat ekki staðfest innskráningu við tilraun til að stofna einkageymslu. Skipunin [npm run github:private](../CONTRIBUTING.md) er ætluð fyrir innskráðan eiganda. Skráningarferlið og samanburður við grein á GitHub voru prófuð með hermdum svörum.

© 2026 Aron Þór Guðmundsson. Allur réttur áskilinn.
