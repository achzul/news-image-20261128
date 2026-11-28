![news-image-20261128](https://make.fun/badge/news-image-20261128.svg)
![rank](https://make.fun/badge/news-image-20261128/achzul/news-image-20261128/rank.svg)
![reward](https://make.fun/badge/news-image-20261128/achzul/news-image-20261128/reward.svg)

# The World Today — 28 November 2026

https://make.fun/bounty/news-image-20261128

A one-image newspaper front page summing up the world news of Saturday 28 November 2026. The program (`main.ts`, Node 22, standard library only) draws every pixel itself — masthead, lead story, six story panels with pictograms, and a ticker of the day's other news — and writes a 1024×1024 PNG to `/output/entry.png`. No network, fully deterministic: two runs produce byte-identical output.

## The day's news in the image

- **Afghanistan (lead):** An explosion at an explosives depot beside a school in Asadabad, Kunar, killed 10 people, most of them students, and wounded about 110 on Saturday morning. Officials blame negligence at the depot. (AP / Reuters)
- **Ukraine:** Russia says its air defences downed 1,246 Ukrainian drones overnight — a record claim; nine people were killed across Ukraine. Kyiv proposed a Black Sea ceasefire. (Reuters)
- **Taiwan:** Local elections across 22 cities and counties; the opposition KMT held Taipei and New Taipei, and voters decided a referendum on reversing the nuclear-free energy policy, as China sent 33 warplanes and eight warships around the island.
- **Australia:** The Liberal-National Coalition won a landslide in Victoria's state election, ending 12 years of Labor government; Jess Wilson to become premier.
- **Gaza:** An Israeli strike killed two Médecins Sans Frontières staff outside a clinic in Gaza City; 17 of MSF's staff have now been killed in Gaza. (MSF)
- **Kenya:** Doomsday cult leader Paul Mackenzie was found guilty of the manslaughter of 123 followers who he told to fast to death in Shakahola forest.
- **Myanmar:** An airstrike on a wedding venue killed about 20 people, including children, witnesses said.
- **Also today (ticker):** An international tribunal rejected Argentina's bid to halt oil drilling off the Falkland Islands; Germany's Bundestag passed a record €556 billion budget for 2027; Spain votes Sunday in a snap general election; EU leaders failed to agree the 2028–2034 budget; the US disabled the ship Pacific Archer in the Gulf of Oman.

## Run it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Output: `out/entry.png` (1024×1024 PNG, under 1 MiB).
