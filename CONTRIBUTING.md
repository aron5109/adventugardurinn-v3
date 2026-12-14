# Þróun og útgáfa

## Skrár

| Slóð | Hlutverk |
| --- | --- |
| [prototype/gardur.html](prototype/gardur.html) | Upphafsskjár, val, strigi, stjórntæki og röð forrita |
| [prototype/park/gardur.js](prototype/park/gardur.js) | Leikklukka, atvik, samskipti og teikning |
| [camera.js](prototype/park/camera.js) | Viðmið, eftirfylgd og sjónarhorn |
| [navigation.js](prototype/park/navigation.js) | Gönguleiðir, aðkomupunktar og leiðarval á korti |
| [shift.js](prototype/park/shift.js) | Tilkynningar, lýsing, gullstjörnur, tímasetning kasta og met |
| [gardur.css](prototype/park/gardur.css) og [menu.css](prototype/menu.css) | Viðmót, hlé, snertistýring og persónuval |
| [docs/GULLY-SPRITES.md](docs/GULLY-SPRITES.md) og [docs/RAVEN-SPRITES.md](docs/RAVEN-SPRITES.md) | Frumrammar og festipunktar persóna |

## Smíði og próf

Notaðu Node.js 22 eða nýrra og Python 3.11 eða nýrra. Leikurinn sjálfur þarf einungis vafra. Smíði með `npm run build` eða `python3 tools/bundle_walk.py` krefst Pillow með WebP-stuðningi. Smíðaforritið les PNG-myndirnar úr `assets/park/`, þjappar þeim taplaust fyrir sjálfstæðu skrána og ber öll lit- og gegnsæisgildi saman við frumritið. Minni PNG-skrár og gögn í `walk/` halda upprunalegu sniði. Við útgáfuna 14. desember var notað libwebp 1.6.0.

```sh
npm install --no-package-lock
npx playwright install chromium
python3 -m pip install -r requirements-dev.txt
npm run build
npm run lint
npm run test:assets
npm test
```

Ef Chromium er þegar uppsett má skilgreina `CHROMIUM_PATH` með fullri slóð á keyrsluskrána. Á Windows má keyra Python-skipanirnar sérstaklega með `python`. Þú getur stillt `JOBS=1` á vél með lítið vinnsluminni.

- `npm test -- v3_` keyrir nýju prófin á hreyfingu, leiðsögn, köstum og heilum vöktum. `npm test` staðfestir fyrst að HTML-skráin sé í samræmi við frumkóðann.
- `npm test -- v3_art` athugar aðdrátt, vistun, lögreglubílinn, ólar hreindýranna og hvort rendur myndist í feldinum á Jólakettinum. Berðu einnig saman [persónurnar](docs/myndefni-v3.png) og [útlitið í garðinum](docs/gardurinn-v3.png).
- `npm run test:routes` keyrir 2.120 göngupróf með báðum persónum.
- `WALK_CHARACTER=Gully WALK_HZ=60 WALK_RATE=5 node tools/check_v3_corners.cjs` prófar göngu með fimm stefnubreytingum á sekúndu. Velja má Gully eða Raven, skjátíðni 30, 60 eða 120 og tíðni innsláttar 5, 10, 15 eða 30. Prófið endurtekur einnig beygjuna við hreindýragerðið níu sinnum.
- `npm run test:soak -- 810` prófar samfellda keyrslu, hlé, tímamörk og endurræsingu í 810 sekúndur. Talan er í rauntíma.
- `REALTIME_PAIRS=1 node tools/check_v3_shift.cjs` spilar öll níu verkefnin með báðum persónum í rauntíma. Án umhverfisbreytunnar keyrir prófið tvær stuttar og tvær langar vaktir með hraðari klukku.
- `TOUCH_ONLY=1 node tools/check_v3_shift.cjs` prófar vaktir Gully og Raven á hermdum snertiskjá í rauntíma. Prófið dregur fingur yfir stýripúðann og snertir hnappa þar sem þeir birtast. Það stöðvast ef annar hlutur hylur miðju hnapps. Ein keyrsla tekur tæpar 19 mínútur. Með `TOUCH_ONLY=1 REALTIME_PAIRS=6 node tools/check_v3_shift.cjs` fást sex skjástærðir í báðum hreyfistillingum.
- Prófanavalmyndin í stillingum birtist á [staðbundinni prófunarslóð](http://127.0.0.1:3000/?debug=1). Þar má kalla fram snjóbyl, fokið skraut, ísbjörn og snjókarl. T sýnir talblöðrur. Met vistast ekki í prófunarham.
- Við breytingar á myndum eða letri skaltu keyra viðeigandi smíðaforrit í `tools/` og síðan endurbyggja HTML-skrána. Samanburður mynda byggir á sömu útgáfu myndasafns og sama WebP-kóðara.

Við breytingar á gögnum skaltu staðfesta uppruna og réttindi, uppfæra [réttindaskrána](COPYRIGHT.md) og endurgera skrá yfir gátsummur með `python3 tools/asset_manifest.py`.

Til að bera saman vinnslutíma í upphafi vaktar, á göngu og við eld má keyra `node tools/profile.cjs`. Niðurstöðurnar sýna millisekúndur við keyrslu í Chromium. Þær segja ekkert um skjátíðni síma.

## GitHub og vefútgáfa

Sæktu [adventugardurinn-v3](https://github.com/aron5109/adventugardurinn-v3) með Git.

```sh
git clone https://github.com/aron5109/adventugardurinn-v3.git
cd adventugardurinn-v3
git status -sb
```

Aðalgreinin heitir `main`. GitHub Pages birtir [leikinn](https://aron5109.github.io/adventugardurinn-v3/) úr rót `gh-pages`. Við útgáfu skal afrita prófaða skrá úr `demo/gonguprofun.html` í `index.html` á þeirri grein og bera saman gátsummur. Varðveittu `.nojekyll`, `404.html` og `LICENSE.txt`. Staðfestu að birtingin klárist í [GitHub Actions](https://github.com/aron5109/adventugardurinn-v3/actions) og prófaðu að hefja vakt á vefnum.

© 2026 Aron Þór Guðmundsson. Allur réttur áskilinn. Sjá [LICENSE](LICENSE).
