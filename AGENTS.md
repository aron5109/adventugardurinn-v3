# Leiðbeiningar fyrir næsta spjall og forritunarvinnu

## Byrja hér

1. Lestu `docs/STATUS.md` fyrst. Þar er núverandi staða, hvað hefur verið prófað og næsta afmarkaða skref.
2. Athugaðu nýjustu stöðu `main` og `gh-pages` á GitHub áður en þú breytir skrám. Ekki gera ráð fyrir að gamalt vinnuafrit sé nýjast.
3. Lestu aðeins þau tækniskjöl sem verkefnið krefst. Fyrir talblöðrur: `docs/TALBLODRUR.md`; fyrir keyrslu og birtingu: `CONTRIBUTING.md`.

## Vinna í litlum áföngum

- Ljúktu einu afmörkuðu verki í einu. Vistaðu breytingar og stöðu á GitHub eftir hvern gagnlegan áfanga; ekki geyma allan framvindutexta eingöngu í spjallinu.
- Uppfærðu `docs/STATUS.md` í sama commit og breytingarnar þegar staða verkefnisins breytist. Skráðu stutta færslu í `docs/WORKLOG.md`.
- Áður en löng prófun eða birting hefst skaltu vista hvað er tilbúið og hvað bíður. Ef vinna stöðvast skaltu skrá nákvæma hindrun og næsta skref.
- Greindu á milli kóða á `main`, prófaðrar HTML-skrár og staðfestrar birtingar á GitHub Pages. Commit á `main` birtir ekki leikinn.
- Ekki merkja próf sem staðfest nema það hafi verið keyrt. Skráðu slóð/útgáfu, niðurstöðu og takmarkanir; sýndarsímastærð er ekki raunverulegur sími.
- Við lok áfanga skaltu gefa notandanum stutta niðurstöðu, GitHub-tengla og hvað er næst. Ekki endurtaka alla verkefnissöguna.

## Kóði, bygging og birting

- Frumkóði: `prototype/gardur.html` og `prototype/park/`.
- Sjálfstæð útgáfa: `demo/gonguprofun.html`. Byggðu hana með `python tools/bundle_walk.py`; ekki breyta henni handvirkt.
- Staðfestu samræmi með `python tools/bundle_walk.py --check`.
- Talblöðrupróf: `node tools/check_speech.cjs <HTML-skrá-eða-vefslóð>`. Uppsetning er í `CONTRIBUTING.md`.
- Kamaratvikið: `prototype/park/incident.js`; rökpróf með `node tools/check_incident_logic.cjs` og vafrapróf með `node tools/check_incident.cjs <HTML-skrá-eða-vefslóð>`.
- Pylsubarinn: `prototype/park/hotdog.js`; hegðun og viðhald í `docs/PYLSUBARINN.md`. `python tools/build_shop_art.py --check`, `node tools/check_hotdog_logic.cjs` og `node tools/check_hotdog.cjs <HTML-skrá-eða-vefslóð>` staðfesta myndir, rök og spilun.
- Síma- og vinnurammar: `python tools/build_incident_art.py` endurbyggir myndblað og rammahnit úr fyrirliggjandi persónurömmum; `--check` staðfestir samræmi. Endurbyggðu síðan HTML-skrána.
- GitHub Pages birtir `gh-pages/index.html`, afrit af prófaðri `demo/gonguprofun.html`. Varðveittu `.nojekyll`.
- Staðfestu birtingarvinnslu, raunverulega vefslóð og samræmi HTML-skráa áður en birting er merkt staðfest.
- Varðveittu óskyldar breytingar. Notaðu vænt fyrra commit við uppfærslu greinar og endurlesið stöðu ef annað commit er komið inn.

## Umfang leiksins
Íslenska er aðalmál. Gully getur leyst erindið við útikamarinn með því að hringja í Raven. Báðar persónur geta gengið inn í kamarinn sjálfan og á pylsubarinn. Jólatréð getur neistað og kviknað í því; fáninn getur fallið og báðar persónur geta híft hann. Hungur, þorsti og streita eru virk. [Næturáfangar](docs/NATURAFANGAR.md) lýsa nýju myndefni, aðgerðum og prófunarskipunum. Prófunartímasetningar eru ekki heil tíu mínútna vakt. Hundurinn og lokauppgjör eru enn á verklistanum.

Lestu `docs/STATUS.md` fyrir staðfesta prófunar- og birtingarstöðu.
