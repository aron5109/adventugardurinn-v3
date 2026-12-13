# Hvað breyttist í garðinum?

13. desember 2026 · [Spila sérprufuna](https://aron5109.github.io/adventugardurinn-v3/snjovaktin/) · [Bera saman hreyfingar](https://aron5109.github.io/adventugardurinn-v3/samanburdur/) · [Spila aðalútgáfu v3](https://aron5109.github.io/adventugardurinn-v3/)

**Sérprufan sækir útlit persónanna í síðustu spilanlegu útgáfu sem fannst í `gemini-fixes`.** Stýring, eftirfylgd myndavélar, verkefni, lýsing og viðmót eru úr v3. Stillingar og met sérprufunnar eru vistuð sérstaklega í vafranum.

![Samanburður á bæjarstjóranum, skautafólkinu, gestum, bílum, börnum, hreindýrum, Jólakettinum og Grýlu í fjórum útgáfum.](snjovaktin-samanburdur.png)

## Tvær ólíkar útgáfur sama dag

Í [fyrri innflutningnum 9. desember kl. 16.15](https://github.com/aron5109/adventugardurinn-gemini-fixes/tree/7e1bc5c3a6c6741db8a65c24a533294cd07477ed) sjást stærri skautarar og sjö stærri gestir. Barnið við tréð er í brúnum fötum. [Síðasta uppfærslan kl. 16.32](https://github.com/aron5109/adventugardurinn-gemini-fixes/commit/027166e32b544907b757b3bc638bad9d0024d520) sótti tvær breytingar úr [PR #4](https://github.com/aron5109/adventugardurinn-i-haska/pull/4).

- [Skautararnir þrír og gestirnir sjö](https://github.com/aron5109/adventugardurinn-i-haska/commit/adb2391a8474ef6af996f5b9934f4c538a929ac5) fengu nýjar teikningar í sömu hlutföllum og Gully. Gestirnir ganga stuttar leiðir við stóra tréð og kofana.
- [Teikning Arons af barninu og skrautinu](https://github.com/aron5109/adventugardurinn-i-haska/commit/c742b7ff908dc6d82a465c5ba7ab91916b1ca602) kom inn á stað 11. Barnið heldur á gulri stjörnu.

Sagan á GitHub sýndi fjórar breytingar á einni grein í `gemini-fixes`. [Viðmið verkefnisins](https://github.com/aron5109/adventugardurinn-gemini-fixes/blob/027166e32b544907b757b3bc638bad9d0024d520/references/README.md) staðfesta báðar breytingarnar. Sjálfstæða leikjaskráin við `027166e`, skráin í [sameiningunni á upprunalegu aðalgreininni](https://github.com/aron5109/adventugardurinn-i-haska/tree/c02ebc2068add6aabeecb9e564fb75456455b14b) og [Snjóvaktin með nýju persónunum](https://aron5109.github.io/adventugardurinn-i-haska/profun/snjovaktin-persosur/) voru eins bæti fyrir bæti. Git-auðkenni skrárinnar var `17750611e301edd64933cf24551f0eed3bf6c6ac`. Rót eldri vefsins og slóðin `/profun/snjovaktin/` sýndu aðrar útgáfur. Yfirferðin nær til þess sem skilaði sér á GitHub. Óbirtar breytingar í AI Studio sjást þar ekki.

## Bílarnir, bæjarstjórinn og gestirnir

- **Lögreglubíllinn.** [Lögreglan og börnin við eldstæðið](https://github.com/aron5109/adventugardurinn-i-haska/commit/69b9776759c85229441ff0d56d80c332857ee782) höfðu þegar verið endurteiknuð. Báðar leikjaskrárnar úr `gemini-fixes` teikna innbyggðan 104×48 SVG-bíl. [Önnur 104×48 mynd af íslenskum lögreglubíl](https://github.com/aron5109/adventugardurinn-gemini-fixes/blob/027166e32b544907b757b3bc638bad9d0024d520/src/assets/images/police_suv_sprite_104x48.png) fylgdi líka með. Í síðustu grafíkbreytingu v3 var sú PNG-mynd tengd við leikinn. Sérprufan notar aftur SVG-bílinn og staðsetur bláu ljósin á þakinu á honum.
- **Bíllinn hans Raven og kerran.** Leikurinn teiknar þau á ferð eftir stefnu og stöðu. Samanburðurinn nær frá útkalli og fram yfir mokstur. Öll 44 sýnin voru eins.
- **Bæjarstjórinn.** [Fyrri uppfærsla Snjóvaktarinnar](https://github.com/aron5109/adventugardurinn-i-haska/pull/3) hafði þegar breytt útliti hans. Gönguskref í fjórar áttir með og án síma skiluðu sömu myndum í útgáfunum fjórum.
- **Aðrir gestir.** Litlar breytingar á tveimur úlpum við jólatréð og andlitum tveggja gesta við snjóboltaleikinn skýra muninn á þessum hópum á aðalslóð v3. Sérprufan endurheimtir sömu teikningar og í síðari gerð `gemini-fixes`.

## Stærð og skýrleiki

[Fyrsta v3](https://github.com/aron5109/adventugardurinn-v3/tree/9504969cce108335452708496f3066a130512fa7) skilaði sömu 1.138 myndsýnum og viðmiðið þegar kvarðinn var festur. Leikurinn opnaðist hins vegar með 120% aðdrætti og reiknaði upplausn leikflatarins á annan hátt. [Næsta útgáfa](https://github.com/aron5109/adventugardurinn-v3/tree/fbe437118f4d7e9acf632796a1b09c6980470e33) færði aðdráttinn í 150% og breytti teikningum. Munurinn á upplausninni hélst. Á láréttum 690×320 skjá gat sami skautari því birst þriðjungi minni á hæð þrátt fyrir sama aðdrátt.

| Skjár í vafra | Snjóvaktin | Aðalslóð v3 við `fbe4371` | Sérprufa v3 |
| --- | --- | --- | --- |
| 1280×720 | 690×388 | 720×405 | 690×388 |
| 390×844 | 333×721 | 336×728 | 333×721 |
| 690×320 | 460×213 | 690×320 | 460×213 |
| 1920×1080 | 873×491 | 800×450 | 873×491 |

Sérprufan notar aftur sömu upplausn og Snjóvaktin og byrjar með 150% aðdrætti. Hún stækkar hvern ramma Jólakattarins í heilu lagi. Það kemur í veg fyrir ljósar rendur milli lína í feldinum. Sú lagfæring sést í samanburðinum þótt litir og teikning séu eins á grunnstærð.

![Sex nærmyndir úr sérprufunni. Hreindýr, snjóboltaleikur, svell, Jólaköttur, kofar og skraut.](snjovaktin-gardur.png)

Nærmyndirnar eru úr 1280×720 prófun með stilltri myndavél, klukku og staðsetningu Jólakattarins. Stjörnurnar í snjónum eru úr v3.

## Mæld samsvörun við síðustu Snjóvaktina

Tölurnar sýna hve oft allir myndpunktar í tilteknu sýni pössuðu við viðmiðið. Hvert sýni er stelling, stefna, tímapunktur eða stök mynd. Ein breyting á húfu getur komið fram í mörgum sýnum. Fjöldinn segir ekkert um hvort teikning sé betri eða verri.

| Atriði | Fyrri gerð `7e1bc5c` | Aðalslóð v3 `fbe4371` | Sérprufa v3 |
| --- | ---: | ---: | ---: |
| Bæjarstjóri | 32/32 | 32/32 | 32/32 |
| Sjö gestir við tréð | 0/112 | 80/112 | 112/112 |
| Tveir gestir við snjóboltaleikinn | 64/64 | 16/64 | 64/64 |
| Grýla | 32/32 | 32/32 | 32/32 |
| Ísbjarnarbúningur | 32/32 | 32/32 | 32/32 |
| Jólakötturinn á grunnstærð | 96/96 | 30/96 | 96/96 |
| Fjögur börn í snjóboltakasti | 288/288 | 0/288 | 288/288 |
| Þrír skautarar | 0/288 | 0/288 | 288/288 |
| Þrjú hreindýr | 72/72 | 0/72 | 72/72 |
| Lögreglubíll | 1/1 | 0/1 | 1/1 |
| Lögregluþjónn | 1/1 | 1/1 | 1/1 |
| Bíll og kerra | 44/44 | 44/44 | 44/44 |
| Eldstæði og börn | 6/6 | 6/6 | 6/6 |
| Barn við tréð | 0/4 | 4/4 | 4/4 |
| Skraut | 0/2 | 2/2 | 2/2 |
| Svið | 24/24 | 24/24 | 24/24 |
| Gully og Raven | 40/40 | 40/40 | 40/40 |
| **Samtals** | **732/1.138** | **343/1.138** | **1.138/1.138** |

Í prófinu teiknar Chromium viðfangsefnin hvert fyrir sig á gegnsæjan flöt við sömu skilyrði. SHA-256 er reiknað yfir liti og gegnsæi allra myndpunkta. Prófið mælir líka aðdrátt og stærð leikflatarins sérstaklega. Það nær ekki til heilla skjámynda, gönguleiða eða alls tímasetningarferlisins. Í [myndasamanburðinum](https://aron5109.github.io/adventugardurinn-v3/samanburdur/) er hægt að stöðva sýninguna og fletta römmum. Þar eru bílamyndirnar kyrrmyndir.

## Endurtaka prófið

Fylgdu [uppsetningu þróunarumhverfisins](../CONTRIBUTING.md). Sæktu `demo/gonguprofun.html` við `7e1bc5c` og `027166e` úr `gemini-fixes` og við `fbe4371` úr v3. Vistaðu þær utan verkefnisins með nöfnunum hér að neðan. Prófin staðfesta auðkenni viðmiðunarskránna. Nota má `CHROMIUM_PATH` til að velja uppsettan Chromium-vafra.

```sh
python3 tools/bundle_walk.py --check
node tools/compare_cast.cjs ../027166e.html demo/gonguprofun.html
node tools/inspect_cast.cjs ../7e1bc5c.html ../027166e.html ../fbe4371.html
npm test -- v3_art cast_viewer
```

Til að mæla eldri útgáfu má skipta síðari skránni í skipuninni fyrir `compare_cast.cjs` út fyrir `../fbe4371.html` eða `../7e1bc5c.html`. Skipunin prentar töfluna og skilar villukóða ef sýni, aðdráttur eða upplausn víkja frá viðmiðinu.

© 2026 Aron Þór Guðmundsson. Allur réttur áskilinn. [Notkunarskilmálar](../LICENSE).
