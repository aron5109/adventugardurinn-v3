# Atvik á vakt

Hér eru 15 uppákomur. Kjarni kamarerindisins (`rink_toilet`) er innleiddur fyrir Gully; hinar 14 bíða útfærslu. [Verklistinn](../ROADMAP.md) lýsir þróunarröðinni og [stöðuskráin](STATUS.md) geymir staðfestar prófanir og birtingarstöðu.

| Fjöldi | Hvað tilheyrir hópnum? |
| --- | --- |
| 2 | Kamarinn er fyrsta erindið með Gully. Hundurinn bíður sem annað erindi. |
| 2 | Jólalagið og óskabréfin bætast við til að gefa vaktinni fjölbreytni. |
| 3 | Ljósbogarnir, hreindýrin og snjóboltinn tengjast vetrarkortinu. |
| 8 | Stuttar uppákomur sem hægt er að prófa og velja á milli. |

Staðanúmer vísa í [leiksvæðið](LEIKSVAEDI.md). Auðkennið við hvert atvik tengir saman lýsingu, myndefni og kóða þess þegar það er innleitt.

### Klósettið við svellið fyllist · `rink_toilet`

- **Vísbending.** Gully fær texta á erindisspjaldi: „Skautagestur: Kamarinn er að fyllast!“ Kortið merkir útikamarinn (10). Skautagesturinn hefur enn enga eigin fígúru eða hreyfingu.
- **Símtal.** Framan við dyrnar opnar **E** eða **Hringja í Raven** síma með einum tengilið. **Hætta við** sendir engan af stað. Staðfest símtal læsir göngunni í 3,6 sekúndur meðan `phone_draw`, `phone_talk` og `phone_pocket` spilast; síðan má Gully ganga í burtu.
- **Raven sem aðstoðarmaður.** Einn Raven birtist með kerruna við þjónustustað nálægt ljósbogunum og fer fasta göngufæra leið að kamrinum á um 10,1 sekúndu. Við hlið dyranna tekur við 8 sekúndna vinna með `bucket_lift`, `bucket_carry` og `bucket_pour`, síðan `happy`. [Vinnurammar Raven](RAVEN-SPRITES.md).
- **Sýnileg lok.** Erindisspjaldið sýnir símtal, ferð, vinnu og lok. Vinnumælir birtist við Raven; merkið yfir kamrinum verður að haki og kortahringurinn grænn. Verklok sjást á spjaldinu þótt Gully sé komin annað. Símtalið eitt lýkur ekki verkefninu.
- **Endurtekning og hlé.** Endurtekin staðfesting símtals býr ekki til annan Raven. **Endurtaka erindið** byrjar nýja beiðni eftir verklok. Endurræsing eða nýtt persónuval hreinsar stöðuna. Opnir gluggar og falinn vafraflipi stöðva tímann og vinnuna.
- **Umfang.** Raven sem valin persóna er enn í gönguprófun og getur ekki sjálfur tekið þetta erindi. Kerra og fata sjást í vinnurömmum hans; sjálfstæðir leikmunir á jörðinni bíða. Erindið hefur enga tíu mínútna vakt eða önnur samtímis verkefni.

Stýringin er í [`prototype/park/incident.js`](../prototype/park/incident.js). Aðgerðarmiðja Gully er `(1437, 1468)`, framan við dyrnar; Raven vinnur til hliðar við hana á `(1414, 1470)`. [Prófunarleiðbeiningar](../CONTRIBUTING.md#prófa-fyrsta-erindið).

### Hundurinn og ljósin · `stall_power`

- **Vísbending.** Hundurinn laumast bak við skúrinn og byrjar að naga rafmagnssnúruna. Starfsmaðurinn tekur eftir að ljósin slokkna.
- **Báðar persónur.** Hugmyndin er að hægt sé að stöðva hundinn snemma. Sé þegar myrkur þarf að lokka hann frá og koma ljósunum aftur á. Enn á eftir að velja aðgerð hvorrar persónu og hlutinn sem hundurinn eltir.
- **Myndefni.** Hundur að ganga, naga og fara frá skúrnum. Tvær útfærslur af skúr, ljós kveikt og slökkt.
- **Prófun.** Spilarinn á að greina hvaða skúr varð rafmagnslaus. Eftir lausn loga ljósin og gestirnir halda sínu striki.

### Jólalagið festist · `tree_music`

- **Vísbending.** „Göngum við í kringum … kringum … kringum …“ Gestirnir halda áfram hring eftir hring og fleiri slást í hópinn.
- **Gully.** Lækkar í tónlistinni, tekur hljóðnemann og syngur næstu línu. Gestirnir klára lagið með henni.
- **Raven.** Fer að hljóðborðinu og skiptir um lag. Einn gestur má taka aukahring áður en hann gengur burt.
- **Prófun.** Báðar lausnir rjúfa lykkjuna. Gestirnir gefa sjónræna vísbendingu sem virkar líka með slökkt á hljóði.

### Óskabréfin fjúka · `wish_letters`

- **Vísbending.** Lokið á póstkassanum skröltir áður en vindhviðan kemur. Sá sem tekur eftir því getur lokað kassanum í tæka tíð.
- **Báðar persónur.** Fjúki bréfin þarf að sækja þrjú. Eitt festist í trénu, annað lendir undir bekk og það þriðja á svellinu. Þeim er síðan skilað og lokið fest.
- **Prófun.** Komi spilarinn tímanlega má ljúka atvikinu áður en bréfin fjúka. Annars þarf að skila þremur ólíkum bréfum. Sama bréf á aðeins að teljast einu sinni. Í gönguprófuninni kemst Gully ekki út á ísinn. Prófum að láta þriðja bréfið renna að bakkanum þar sem hægt er að ná til þess.

## Fyrsta spilaprófun

Prófum nú ferðina að kamrinum, símtalið og hvort Gully taki eftir verklokum eftir að hún gengur frá. Hundurinn við einn kofa er næsta fyrirhugaða viðbót svo hægt verði að sinna tveimur erindum samtímis. Síðar fær Raven sem valin persóna eigin aðgerðir fyrir sömu verkefni.

## Þrjár uppákomur af vetrarkortinu

Númer staða fylgja [kortinu](LEIKSVAEDI.md). Atvikin hér fyrir neðan eru fyrirhuguð verkefni í tíu mínútna vaktinni. Í gönguprófuninni er hægt að ganga um svæðið og reyna á úthald persónanna.

| Staður og auðkenni | Hvað gerist? | Aðgerð og lok |
| --- | --- | --- |
| 7 · `arch_blackout` | Rafmagnið fer af ljósbogunum. Ef bilunin stendur of lengi kviknar eldur í þeim. | Gully eða Raven þarf að bregðast við áður en eldurinn kviknar. Tími til viðbragða, viðgerð og afleiðing elds bíða spilaprófunar. |
| 13 · `reindeer_droppings` | Hreindýrin skilja eftir sig skít þar sem þau ganga um. | Starfsmaður fer á staðinn og hreinsar upp. Atvikinu lýkur þegar svæðið er orðið hreint. |
| 12 · `snowball_hit` | Barn kastar snjóbolta í þá persónu sem spilarinn stýrir. Þetta getur hent bæði Gully og Raven. | Gönguhraði lækkar í **30 sekúndur** frá höggi og fer síðan aftur í venjulegan hraða viðkomandi persónu. Stærð hraðalækkunar og áhrif annars höggs bíða prófunar. |

## Átta hugmyndir með húmor

| Staður og auðkenni | Uppákoman | Hvað gerir spilarinn og hvernig endar þetta? |
| --- | --- | --- |
| 16 → 8 · `hotdog_gull` | **„Ein með öllu!“** Raven heldur að pylsan sé handa sér. Hún er fyrir jólasveininn á sviðinu. Máfurinn á þakinu hefur líka augastað á henni. | Komdu pylsunni frá Pulsuvagninum á sviðið. Náði máfurinn henni? Sæktu aðra. Afgreiðslumaðurinn spyr: „Máfurinn aftur?“ |
| 8 · `stage_count_in` | **„Einn, tveir, þrír og …“** Jólasveinarnir telja í lagið en enginn man hver á að byrja. Gestirnir byrja að telja með. | Gefðu gítarleikaranum merki á fjórða slagi. Missirðu af því segir hann: „Fínt. Tökum þetta frá byrjun.“ |
| 9 · `family_photo` | **„Geturðu tekið eina mynd?“** Fyrst eru þau tvö. Svo kemur amma. Pabbi er enn í pylsuröðinni. | Veldu hvenær þú smellir af. Bíðirðu of lengi er hreindýr komið fremst og fjölskyldan horfin á bak við hornin. |
| 10 · `occupied_boots` | **„Það er búið að vera einhver þarna inni í korter!“** Röðin lengist og undan hurðinni sjást tvö stígvél. | Bankaðu og athugaðu málið. Raven skildi stígvélin eftir til þerris. Gully getur hringt í hann: „Raven. Ertu nokkuð berfættur?“ |
| 6 · `runaway_seal` | **Selurinn er strokinn.** Barn ýtir of fast í sellaga skautahjálpina. Hún rennur ein yfir svellið og gestur við bakkann klappar fyrir henni. | Gakktu meðfram svellinu og gríptu selinn þar sem hann kemur að bakkanum. Barnið kallar: „Aftur!“ |
| 11 · `raven_exhibit` | **Raven er orðinn hluti af sýningunni.** Hekluð lengja á trénu hefur krækst í úlpuna hans. Barn bendir á hann: „Þennan gerði ég!“ | Raven rekur sporin að réttri grein. Ef þú stýrir Gully geturðu losað hann á meðan hann stendur grafkyrr fyrir myndatöku. |
| 2 · `receipt_queue` | **„Viltu kvittun?“** Prentarinn í baksturskofanum heldur áfram eftir eina piparköku. Gestur heldur að ný röð byrji þar sem pappírinn endar. | Stöðvaðu prentarann og rúllaðu kvittuninni upp áður en röðin nær að næsta kofa. Á miðanum stendur *1 stk. piparkaka.* |
| 15 → 8 · `marshmallow_beard` | **Sykurpúðinn situr eftir.** Gestur lyftir tómum grillpinna. Sykurpúðinn situr fastur á skegginu á jólasveininum við hliðina. | Náðu til sveinsins áður en hann fer á sviðið. Verðirðu of seinn byrjar hann næsta lag með sykurpúðann enn í skegginu. |

### Tillaga að spilaprófun á húmornum

Prófum snjóboltann, selinn og pylsuferðina fyrst úr þessum hugmyndum. Selurinn reynir á staðsetningu og pylsan á ferðatíma. Síðan má láta snjóbolta hitta Raven í miðri pylsuferðinni. Raven hægir á sér í 30 sekúndur. Máfurinn heldur sínum hraða.
