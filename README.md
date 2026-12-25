# JSS Noida in 3D

A walkable 3D model of the JSS Noida campus (Sector 62, Noida) that runs in the browser. Start at the main gate, walk to any block, step down into the library, drive a campus cart, or fly over everything.

![Academic Block I in the model](docs/academic-block-1.jpg)

> **Unofficial student concept.** This is not an official website of JSS University, JSSATE or JSS Mahavidyapeetha. The buildings are modelled by eye from public photos and videos, so details can differ from the real campus.

![Main gate, temple, Academic Block III, girls' hostel, courtyard and library](docs/places.jpg)

## The film

[![Watch the 30-second film](film/poster.jpg)](https://github.com/Bunny-777/JSS-Noida/raw/main/film/JSS-Noida-intro.mp4)

A 30-second animated introduction to the college, with sound. [Download it here](https://github.com/Bunny-777/JSS-Noida/raw/main/film/JSS-Noida-intro.mp4) (93 MB, Full HD). Everything in it was built and rendered in Blender. Map data © OpenStreetMap contributors.

## What is in it

- **24 places**, each with its name in English and Hindi and a short description: the gates, Academic Blocks I to V, the library, the courtyard, the Shree Vinayaka Temple, the cafeteria and multipurpose hall, the workshop, the hostels, the sports ground, the basketball court and the rest.
- **Free roaming** on foot, in a cart or in the air. You can climb the outside stairs, land on roofs and sit on benches.
- **A guided tour** of 20 stops with captions, for showing the campus on a projector without touching the controls.
- **A map with directions**: pick a place and follow the line on the ground.
- **Any time of day**, from sunrise to night with the lamps on.
- **Photo mode**, and a link that opens the model at the exact spot you are standing on.
- **Realistic students and staff** who walk, sit, eat, study and talk to each other in Hindi, with voices and English subtitles: classes, CIA dates, the date sheet, placements, Python, GATE and the confession page.
- **Talk to anyone**: hold `E` and speak, or type. An AI answers in character, in Hindi with an English translation. See [Talking to students](#talking-to-students).
- **Real Indian vehicles**: Swift, City, Punch, Thar, Scorpio, Fortuner, Bullet, auto-rickshaw and scooties park, leave and drive around by themselves, and you can drive every one of them. Many number plates carry the owner's community, the way you see it around western UP. The numbers are made up.
- **Loud music**: cars drive past with the bass up. Press `R` for your own stereo, with Haryanvi, Punjabi and Delhi hip-hop songs from YouTube, three beats made for this project, or songs from your computer.
- **The lane outside the gate**: a chai tapri, paan shop, momo cart, coaching posters, autos, cows and dogs, and friends dancing beside a Thar.
- **People who react**: they greet you, stare, jump at a horn, complain when you bump into them and fall over like real bodies.
- **Games you can play**: gully cricket, volleyball and five-a-side football, each with a scoreboard.
- **Hostel gates** where guards check ID cards and bags before students go in.
- **A tea stall and cafeteria**, rain with umbrellas, a Zealicon fest night with music and lights at the open stage, a class bell and a list of things to do.

![A Zealicon fest night, gully cricket, a rainy day and the boys' hostel gate](docs/campus-life.jpg)

![Academic Block I and the temple in the evening](docs/evening.jpg)

## Run it

You need [Node.js](https://nodejs.org), version 22.12 or newer (20.19 also works).

```
npm install
npm run dev
```

Then open http://localhost:5188.

## Talking to students

The talking feature needs a free [Groq](https://console.groq.com/keys) API key. Copy `.env.example` to `.env`, put your key in it and start the site again. The key stays on your computer: `.env` is never uploaded and the browser never sees it.

It works with `npm run dev` and `npm run preview`, because both run the small server in `server/ai.js`. On plain web hosting such as GitHub Pages there is no server, so students there answer with a few recorded lines instead. What you say is sent to Groq to be turned into text and answered.

The students' written lines are already recorded. For spoken AI answers, also put an [ElevenLabs](https://elevenlabs.io) key into `.env`; the text of each answer is then sent to ElevenLabs. The free plan is for non-commercial use and has a monthly limit. When it runs out, answers appear as text only. After changing a line in `src/data/talks.js`, run `npm run voices` to record it.

## Show it or publish it

```
npm run build
```

This writes the finished site to `dist/` (about 58 MB). Copy that folder to any web server, for example GitHub Pages or a folder on the college site. It needs no database and loads nothing from other sites, except YouTube when somebody plays a song from there.

To present it from your own laptop, even without internet, run `npm run preview` after building and open the address it prints. Opening `dist/index.html` by double-clicking does not work, because browsers block it.

**Laptops with two graphics chips:** browsers often pick the slower one. In Windows, open Settings > System > Display > Graphics, add your browser, choose "High performance", and restart the browser. The model runs without this, but looks sharper and smoother with it.

## Controls

| Key | Action |
| --- | --- |
| `W` `A` `S` `D` or arrows | Walk, drive, fly |
| Mouse | Look around (click the picture first, `Esc` to release) |
| `Shift` | Run, or drive and fly faster |
| `Space` | Jump, brake the cart, or rise when flying |
| `C` | Sink when flying |
| `E` | Act: talk to someone, get into a car, join a game, order chai, sit down, enter the library. Hold it to speak while talking |
| `V` | Switch between your own eyes and a view from behind |
| `F` | Fly, and press again to land |
| `M` | Map |
| `T` | Guided tour |
| `I` | About the place you are at |
| `N` | Time of day, rain and fest night |
| `J` | Things to do |
| `B` | Horn |
| `R` | Car stereo |
| Click or `K` | Punch |
| `G` | Grab somebody, then throw |
| `X` | Fall over |
| `P` | Photo mode |
| `O` | Settings: graphics quality, sound, number of students |
| `H` | Hide the interface |

**Cricket:** `Space` or click to swing when the ring turns green, `A` `D` to aim, `W` to hit it high, `S` to defend.
**Volleyball:** run to the ring and press `Space` or click when it turns green. The ball goes where you look.
**Football:** hold `Space` or the mouse button and let go to shoot, `Q` to pass, `Shift` to sprint.
In every game, `E` leaves.

On phones and tablets, a pad and buttons appear on the screen. Game controllers work too.

## How it is made

Plain JavaScript with [Three.js](https://threejs.org), built by [Vite](https://vite.dev). The buildings, trees, textures and sounds are generated by the code when the page opens. The people, vehicles and Hindi voices are ready-made files in `public`, and the scripts that made them are in `scripts`.

| Folder | Contents |
| --- | --- |
| `src/data` | Campus layout, roads and the text for each place |
| `src/world` | Buildings, trees, people, vehicles and the city around the campus |
| `src/engine` | Drawing: light, sky, materials and screen effects |
| `src/play` | Walking, driving, games, conversations, campus life, the tour and sound |
| `src/ui` | Buttons, map and panels |
| `server` | The AI answers for talking to students |
| `public`, `scripts` | People, vehicles and voices, and how they were made |

To change what a place says, edit `src/data/places.js`.

## Accuracy

Closest to the real campus: the positions and outlines of the buildings, the main gate, the fronts of the academic blocks, the temple and the hostels.

Approximate: the backs of buildings, interiors, some service buildings, trees, and the city beyond the nearest streets.

## Credits

- Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), available under the Open Database License.
- Facts about the campus: the institute's [infrastructure](https://jssaten.ac.in/pview/infrastructure) and [hostel](https://jssaten.ac.in/pview/hostel) pages, and the signboards on campus.
- Looked at while modelling, but not included here: a public [campus walk-through video](https://www.youtube.com/watch?v=faGlYX9Rwu4), photos on the institute's website and Esri World Imagery satellite pictures.
- People: made with [MPFB](https://static.makehumancommunity.org/mpfb.html) for Blender and [MakeHuman](https://static.makehumancommunity.org) community skins, hair and clothes.
- Hindi voices: generated with [ElevenLabs](https://elevenlabs.io), free plan, non-commercial use only.
- Movements of the people: [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox), MIT licence.
- Vehicles, all from Sketchfab under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), made lighter and recoloured here by `scripts/cars/real.py`:
  - [Suzuki Swift](https://sketchfab.com/3d-models/suzuki-swift-218c3c0c6afd4d0eb343bd50d8868fd0) by Casacade Models
  - [Honda City 2017](https://sketchfab.com/3d-models/x-75671276d4da476294202a5dc050a99e) by dewa
  - [Tata Punch](https://sketchfab.com/3d-models/tata-punch-1a85da7678ba4f708cfbee0d9303c5d7) by RahulD
  - [Thar 4x4](https://sketchfab.com/3d-models/thar-4x4-66ee970b18014c98a1750064b65657b0) by MB_Mahesh
  - [Scorpio (high poly)](https://sketchfab.com/3d-models/x-72d817ff5bb5467a9a4af5b8bcec3049) by Gouravsuthar
  - [Toyota Fortuner 2021](https://sketchfab.com/3d-models/x-a70b997f11b7482e9affbf318a508f85) by Asadawut.Kaewma
  - [Autorikshaw](https://sketchfab.com/3d-models/x-5775d012693741008acff9dad410e92d) by bhagathartworks
  - [Royal Enfield Bullet](https://sketchfab.com/3d-models/x-209f0fa04295402eac5ba4953e95f268) by iGauravRajput
- Fonts: Rozha One and Mukta, both under the SIL Open Font License.
- Libraries: Three.js, three-mesh-bvh, Rapier and Clipper.

The names and emblems of JSS belong to their owners. Vehicle names belong to their makers; this project has nothing to do with them. Businesses, posters and phone numbers in the lane are invented.
