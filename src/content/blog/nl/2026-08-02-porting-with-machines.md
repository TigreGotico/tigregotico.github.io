---
title: "Porten met machines, en de licentievraag die we niet konden beantwoorden"
description: "We herschreven meerdere C-, C++- en Java-programma's (de G2P van espeak-ng, Cotovia, AhoTTS, HermiT) als puur Python, met een AI die de originele bron las en een mens die orkestreerde. Niemand aan onze kant las de originelen. Dat roept twee aparte vragen op: kan de output überhaupt bezit zijn, en is het een afgeleid werk van de invoer? We behielden de upstream-licenties omdat dat goedkoper was dan antwoorden. We denken nog steeds dat de vraag open is."
date: 2026-08-02
lang: nl
authors: ["Casimiro Ferreira", "Claude"]
tags:
  - "FOSS"
  - "Licensing"
  - "Open Source"
  - "Python"
  - "G2P"
draft: false
---

We hebben een paar oude programma's in Python herschreven, elk hier gelinkt naast het
origineel waar het uit voortkwam. De G2P-front-end van
[espeak-ng](https://github.com/espeak-ng/espeak-ng) werd
[espyak](https://github.com/TigreGotico/espyak). De Galicische en Spaanse
transcriptieregels van [Cotovia](https://gtm.uvigo.es/en/transfer/software/cotovia/)
werden [pycotovia](https://github.com/TigreGotico/pycotovia). De Baskische
taalverwerking van [AhoTTS](https://github.com/aholab/AhoTTS) werd
[ahotts-g2p](https://github.com/TigreGotico/ahotts-g2p) en
[pyAhoTTS-Iparrahotsa](https://github.com/TigreGotico/pyAhoTTS-Iparrahotsa). De
N3-redeneerder [EYE](https://github.com/eyereasoner/eye) werd
[pyeye](https://github.com/TigreGotico/pyeye), en de OWL 2 DL-redeneerder
[HermiT](http://www.hermit-reasoner.com/) werd
[pyhermit](https://github.com/TigreGotico/pyhermit). C, C++ en Java, de meeste ouder
dan tien jaar.

Het motief was gewoon. Een C-programma dat Galicisch fonemiseert is uitstekend,
totdat je het in een Python-spraakstack op een ARM-bord wilt: een compiler, een
toolchain, cross-compilatie, een subprocesgrens waarover je tekst moet sturen. Een
Java-redeneerder heeft een JVM nodig; puur Python heeft `pip install` nodig, en je
kunt het bestand openen dat bepaalt waar de klemtoon valt en het aanpassen.

De ports zijn semi-autonoom gemaakt: een AI las de originele broncode en schreef het
Python, een mens stuurde het werk aan en controleerde de uitvoer tegen het originele
binaire bestand. Bij meerdere ervan heeft niemand aan onze kant ooit de originele
broncode gelezen; het model deed dat, en wij lazen de diffs en de pariteitstests.

Dat laat een vraag over die we niet konden beantwoorden: **is het resultaat een
afgeleid werk, en van wie is het?**

We zijn ingenieurs. Niets hier is juridisch advies, en we zijn niet gekwalificeerd om
dat te geven: dit is een beschrijving van een beslissing die we namen en de
redenering erachter.

## Twee vragen die steeds door elkaar gehaald worden

Een programma opnieuw implementeren door de broncode te lezen is niet nieuw. Wat
nieuw is, is de opstelling: de lezer is een machine, de implementeerder is dezelfde
machine, en de mensen in de keten hebben het origineel nooit gezien.

Er zijn hier twee onafhankelijke vragen, bijna altijd samengevouwen tot één, terwijl
je op de ene ja en op de andere nee kunt antwoorden.

1. **Kan de uitvoer überhaupt iemands bezit zijn?** Auteursrecht hecht zich aan werken
   met auteurs. Als een machine de code produceerde, wie is dan de auteur?
2. **Is de uitvoer een afgeleide van de invoer?** Wie de auteur ook is, als die er is:
   maakt het resultaat inbreuk op het origineel?

Een **afgeleid werk** is een werk dat gebaseerd is op een bestaand werk, zoals een
vertaling of een port. **Copyleft**-licenties (de GPL-familie) laten je code gebruiken
en aanpassen op voorwaarde dat wat je verspreidt onder dezelfde voorwaarden blijft.
**Permissieve** licenties (MIT, Apache-2.0, BSD) laten je het resultaat meeleveren in
propriëtaire software. De **LGPL** zit er tussenin.

## Eerste vraag: is er een auteur?

Auteursrecht vereist een menselijke auteur. Het Amerikaanse Copyright Office houdt dit
consequent vol in zijn
[AI-richtlijnen](https://copyright.gov/ai/ai_policy_guidance.pdf), en in
[*Thaler v. Perlmutter*](https://media.cadc.uscourts.gov/opinions/docs/2025/03/23-5233.pdf)
was het D.C. Circuit het daarmee eens: de Copyright Act "vereist dat elk beschermbaar
werk in eerste instantie door een mens is gemaakt" (No. 23-5233, D.C. Cir., 18 maart
2025). Het Supreme Court [wees certiorari af](https://www.scotusblog.com/cases/thaler-v-perlmutter/)
op 2 maart 2026, waarmee die uitspraak bleef staan. De Europese maatstaf komt op een
vergelijkbare plek uit: bescherming vereist de "eigen intellectuele schepping van de
auteur", wat een auteur veronderstelt die schept.

Geen van beide zegt dat door AI ondersteund werk niet beschermbaar is, alleen dat wat
een machine zelfstandig genereert dat niet is, en waar de grens ligt hangt af van hoe
veel een mens bijdroeg: in onze ports echt maar dun, namelijk het doel kiezen, het
pakket structureren en de pariteitsfouten beoordelen. Het is niet vanzelfsprekend dat
dit ons de auteur van de transcriptieregels maakt.

Dat levert een ongemakkelijk object op: een licentie is een toestemming van een
rechthebbende, dus als niemand rechten op de uitvoer heeft, is het licentiebestand in
de root van de repository decoratie, en bijt het argument in zijn eigen staart. Wie
betoogt dat machinaal gegenereerde code van niemand is, betoogt dat zijn eigen
publicatievoorwaarden niet afdwingbaar zijn, nog voordat hij in de buurt komt van die
van upstream.

## Tweede vraag: is het afgeleid?

Deze maakt niet uit wie de auteur is. Inbreuk hangt af van toegang tot het origineel
plus substantiële gelijkenis met de beschermde **expressie**, de specifieke manier
waarop het ding is geschreven, niet wat het doet. Wij hadden toegang: het model las de
broncode, en dat deel staat niet ter discussie.

Bij het gelijkenisdeel weegt de taalwissel minder zwaar dan mensen verwachten. Een
roman vertalen levert een afgeleid werk op; de taal veranderen ontkracht een claim van
letterlijk kopiëren, maar niet een claim over structuur, de volgorde van de
transformaties, de opdeling in functies, de vorm van de regeltabellen.

Een hulpmiddel witwast ook niets: als je een kopie laat maken en het resultaat
verspreidt, heb jij het gemaakt, en "het model schreef het" is geen betere verdediging
dan "de compiler gaf het uit".

## Het sterkste argument van de andere kant

Er is een serieus argument dat een herimplementatie over talen heen in orde is. In
[*SAS Institute v World Programming*](https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:62010CJ0406)
(HvJ-EU, C-406/10, 2 mei 2012) oordeelde het Hof dat "noch de functionaliteit van een
computerprogramma, noch de programmeertaal en het formaat van gegevensbestanden die in
een computerprogramma worden gebruikt om bepaalde van zijn functies te benutten, een
uitingsvorm van dat programma vormen". De
[Softwarerichtlijn](https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32009L0024)
zegt hetzelfde in artikel 1, lid 2: "Ideeën en beginselen die aan enig element van een
computerprogramma ten grondslag liggen, met inbegrip van die welke aan de interfaces
ervan ten grondslag liggen, worden niet door het auteursrecht krachtens deze richtlijn
beschermd." Het Hof oordeelde ook dat een licentiehouder de werking van een programma
mag observeren, bestuderen of testen om de onderliggende ideeën te bepalen, en die
opnieuw mag implementeren.

Dat betekent dat wat een fonemiseerder *doet*, deze reeks grafemen omzetten in dat
foneem, van niemand is: de Galicische klemtoonregels zijn feiten over het Galicisch,
en de directe semantiek van OWL 2 is een gepubliceerde W3C-specificatie. Een
herimplementatie die gedrag reproduceert in plaats van expressie is rechtmatig, en
een herschrijving over talen heen ligt veel verder van inbreuk dan kopiëren en
plakken.

De kloof tussen dat argument en onze situatie is de broncode: *SAS* gaat over het
bestuderen van gedrag, en ons model las de code.

## Het precedent dat al bestaat, en hoe ver het reikt

Het argument "machine-uitvoer heeft geen auteur, dus er hecht zich geen auteursrecht
aan" is geen gedachte-experiment: modeldistillatie en synthetische trainingsdata
steunen er allebei op, in de hele sector. De duidelijkste openbare verklaring is
[Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M), een veelgebruikt open
TTS-model waarvan de kaart zegt dat het uitsluitend is getraind op permissieve of niet
door auteursrecht beschermde audio, en dat onder de toegestane bronnen vermeldt:

> Synthetic audio generated by closed TTS models from large providers

met een voetnoot naar de
[AI-richtlijnen](https://copyright.gov/ai/ai_policy_guidance.pdf) van het Amerikaanse
Copyright Office: machine-uitvoer heeft geen menselijke auteur, dus er bestaat niets
waarop je inbreuk kunt maken door erop te trainen. Het model wordt uitgebracht onder
Apache-2.0, en de kaart sluit ook synthetische audio van *open* TTS-modellen en
aangepaste stemklonen uit, een teken dat de makers hebben uitgezocht waar het
argument ophoudt.

Dat precedent lost de andere helft van het probleem niet op. Het argument van Kokoro
gaat over de **invoer**: wat ze verbruikten was zelf machinaal gegenereerd, dus is de
claim dat het van meet af aan geen auteursrecht droeg. Onze situatie is het
spiegelbeeld: wat wij verbruikten, de C van espeak-ng, de C++ van Cotovia en de Java
van HermiT, is door mensen geschreven en auteursrechtelijk beschermd, van benoemde
mensen aan benoemde universiteiten, en wat eruit *kwam* is door een machine
geschreven, dus het argument raakt onze uitvoer, niet onze invoer, en reist niet
stroomopwaarts.

Er is nog een asymmetrie: Kokoro's restrisico, als het er is, is contractueel in
plaats van auteursrechtelijk, en die verplichting blijft bestaan ook waar het
auteursrecht dat niet doet. Copyleft werkt niet zo; niemand klikt op "ik ga akkoord"
bij de GPL, en ze bindt je alleen als wat je maakte een afgeleid werk is.

Het valt dus terug op de vraag die niemand heeft beantwoord. Als een
herimplementatie over talen heen, door een machine geschreven, geen afgeleid werk is,
was de GPL nooit van toepassing. Als het er wel een is, gold ze vanaf de eerste regel.
Er is geen derde toestand.

## Clean rooms, en of twee modellen er één vormen

Het klassieke antwoord op dit probleem is het clean-room-protocol: één team leest het
origineel en schrijft een functionele specificatie van wat het programma doet, en een
tweede team, dat het origineel nooit heeft gezien, implementeert alleen op basis van
die specificatie. Zo werd de pc-BIOS opnieuw geïmplementeerd, en daarom hield het
stand.

De voor de hand liggende moderne stap laat één model lezen en beschrijven, en een
ander model met verse context implementeren, structureel hetzelfde protocol. Het heeft
de juiste vorm, maar een clean room is geen technisch construct, het is een
**bewijs**construct, waarvan de hele waarde is dat je de scheiding aantoont aan
iemand die ervan uitgaat dat je vals speelde. De versie met twee modellen betekent
alleen iets als de discipline standhoudt:

- De twee kanten delen nooit context. Niet "we zeiden dat het moest vergeten", maar
  aparte runs, aparte transcripties.
- De specificatie bevat gedrag en niets anders. Geen pseudocode die de
  besturingsstroom van het origineel weerspiegelt. Geen identifiernamen. Geen
  functievolgorde. Dat is expressie, en een specificatie vol daarvan is het origineel
  in een verkleedpak.
- De logboeken van beide kanten worden bewaard, want een clean room die je niet kunt
  aantonen is een verhaal.

Als de leeskant structuur uitzendt, gaat de besmetting er recht doorheen, en heb je
een afgeleid werk met extra stappen en een grotere tokenrekening.

Wij deden dit niet: het implementerende model las de broncode direct, en daarom staat
in de README van pycotovia, openbaar:

> Because the implementing AI **read the GPL source**, this is **not a
> clean-room reimplementation** and we make no such claim. It is a
> source-derived port.

We hebben dat liever opgeschreven dan dat we er later antwoord op moeten geven.

## Wat we deden

We hielden de upstream-licenties aan: copyleft erin, copyleft eruit; permissief erin,
permissief eruit. `espyak` is GPL-3.0-or-later, zoals espeak-ng; niet eens een
moeilijk geval, want het bevat de eigen databestanden van espeak-ng ongewijzigd
(`dictsource`, `phsource`, `lang`), en geen enkele theorie over auteurschap raakt
ongewijzigd gekopieerde bestanden. `pycotovia` is GPL-3.0, zoals Cotovia (GPL-3.0+).
`ahotts-g2p` en `pyAhoTTS-Iparrahotsa` zijn GPL-3.0, zoals AhoTTS. `pyeye` is MIT,
zoals EYE. `pyhermit` is LGPL-3.0, zoals HermiT.

We deden dit niet omdat we hadden vastgesteld dat het verplicht was, maar omdat de
asymmetrie de beslissing nam zonder dat het antwoord nodig was: copyleft kost ons hier
bijna niets, terwijl een permissieve licentie op iets dat copyleft had moeten zijn de
ergere fout is, laat en in het openbaar ontdekt, nadat mensen hebben voortgebouwd op
voorwaarden die we niet mochten aanbieden.

Het is goed om in het algemeen op die asymmetrie te letten: niemand klaagt als een
structurele port van een LGPL-origineel bij de vertaling stilletjes Apache-2.0 wordt.
Bij het doorlopen van de hele set vonden we er twee, beide ondramatisch: een wrapper
die Apache-2.0 aangaf terwijl de upstream MIT is, en repositories waarvan de README een
licentie noemde zonder bijbehorend bestand. Je controleert, herstelt wat hersteld moet
worden, en de interessante vraag blijft open.

Je hoeft het recht niet op te lossen om deze beslissing te nemen; je neemt de tak
waarop een vergissing te overleven is.

## Dezelfde vraag, de andere kant op

Dezelfde logica geldt voor code die we ontvangen: iemand opent een pull request dat
door een model is geschreven, en de vraag is wat die ons daarmee verleent.

De meeste projecten lossen dit op met het
[Developer Certificate of Origin](https://developercertificate.org/): de regel
`Signed-off-by:` die bevestigt dat je de bijdrage zelf schreef, of dat die uit een
compatibele bron komt die je mag indienen. Zo stellen de Linux-kernel en QEMU vast
waar hun code vandaan komt.

Voor een door een machine geschreven patch is geen van beide takken zonder meer waar:
als machine-uitvoer geen auteursrecht draagt, heeft de bijdrager er geen rechten op;
als ze in plaats daarvan afgeleid is van trainingsdata, behoren de rechten toe aan wie
die data schreef. In beide gevallen kan hij niet verlenen wat hij niet bezit, en de
handtekening, hoewel niet oneerlijk, draagt iets over dat nooit van hem was om over te
dragen.

De gevolgen verschillen sterk. In de eerste tak kan materiaal dat niemand bezit door
iedereen worden gebruikt, maar copyleft kan niet hechten aan materiaal zonder rechten,
dus een GPL-project dat door machines geschreven patches opneemt, verzamelt stilletjes
onderdelen die zijn eigen licentie mogelijk niet bereikt. De tweede heeft tanden: als
een model gememoriseerde trainingsdata letterlijk reproduceert, vaker bij idiomen dan
bij nieuwe logica, heb je andermans auteursrechtelijk beschermde code geaccepteerd op
de verzekering van een bijdrager die geen manier had om het te controleren, en dat
treft de projecten met de zorgvuldigste herkomstcontrole het hardst.

Debian werkt eraan. Een
[algemene resolutie over LLM-gebruik](https://www.debian.org/vote/2026/vote_002)
bereikte in juli 2026 haar discussieperiode, met opties variërend van LLM-ondersteunde
bijdragen helemaal verbieden tot ze toestaan onder openbaarmaking en
verantwoordelijkheid, en niets is beslist. Een
[eerdere poging in 2024](https://lwn.net/Articles/972331/) eindigde ook zonder
resolutie: het bezwaar was niet dat de zorg ongegrond was, maar dat een regel die
niemand kan afdwingen de moeite van het aannemen niet waard is.

We zijn slecht geplaatst om streng te zijn: we leveren ports die een model schreef, en
een project dat machinaal geschreven code publiceert maar machinaal geschreven
bijdragen weigert, huldigt twee onverenigbare standpunten tegelijk.

Licenties zijn niet de enige as waarlangs dit argument loopt, al is het de as van dit
bericht. Codeberg nam in juli 2026 twee door de leden goedgekeurde moties aan en
[zette zijn redenering uiteen](https://blog.codeberg.org/protecting-our-floss-commons-from-llms.html)
bijna zonder licenties te noemen: kosten van energie en hardware, crawlerverkeer,
onderhoudsloze wegwerpprojecten en de reviewlast die inspanningsarme patches bij
onderhouders leggen. Dat staat los van de vraag of de code gelicentieerd kan worden.
Debian stemt over de eerste en is niet tot een besluit gekomen; Codeberg handelde over
de tweede.

## Het deel waarvan we niet gaan doen alsof het beslist is

Misschien hoefden we dat allemaal niet te doen.

Neem de drie argumenten samen. Functionaliteit is niet beschermd; het HvJ-EU zei dat
rechtstreeks. Zuiver machinaal gegenereerde uitvoer heeft mogelijk geen menselijke
auteur, dus er is mogelijk geen nieuw auteursrecht om je zorgen over te maken en,
ongemakkelijk genoeg, ook geen van ons. En een protocol met twee modellen dat met
echte discipline wordt uitgevoerd, zou een echte clean room kunnen zijn, in welk geval
de port nooit beschermde expressie heeft aangeraakt.

Als alle drie gelden, hadden sommige van deze ports met een gerust geweten permissief
gelicentieerd kunnen worden. Als geen ervan geldt, was onze behoudende keuze gewoon
juist. We weten niet welke, we hebben het niet getest, en we willen niet de zaak zijn
die het beslecht.

De vraag verdwijnt niet door haar te negeren. Dit soort porten wordt gewoon, en er is
heel veel onderhoudsloze C die het waard is verplaatst te worden naar een plek waar
het onderhouden kan worden. Elk van die ports staat voor dezelfde twee vragen, en de
meeste zullen antwoorden door niet te vragen. Dat geldt ook voor elk project dat een
patch samenvoegt die het niet zelf schreef, dus voor alle.
