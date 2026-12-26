<p align="center">
  <img src="docs/title.png" alt="ANYTHING, ANYWHERE, printed on a folded sheet of paper" width="640">
</p>

<p align="center">
  <b>A four minute animated film, drawn entirely by code.</b><br>
  A sheet of paper that can turn into anything, and the woman who folded it. Claude Opus 5.6 wrote the code; the code draws all 5,760 frames, up to 4K. No video model, no image generator, no graphics library.
</p>

<p align="center">
  <a href="#watch-it-being-drawn">Watch it being drawn</a> ·
  <a href="#make-the-film-file">Make the film file</a> ·
  <a href="#how-a-frame-is-made">How a frame is made</a> ·
  <a href="#where-things-are">Where things are</a> ·
  <a href="#what-the-code-did-not-draw">What the code did not draw</a> ·
  <a href="CREDITS.md">Credits</a>
</p>

<p align="center">
  <img src="docs/reel.gif" alt="Moments from the film: a city of paper, the year 2036, a whale, a paper cup, the number nine tram, a mountain with a flag, a paper sun, everything at once, a new world and the way back home" width="100%">
</p>
<p align="center"><sub>Fourteen moments of the film. Every frame came out of the JavaScript in this repository.</sub></p>

## The film

The year is 2036. AI did not destroy us. It translated the whales, it found the other sock, and one night, in a little workshop, it helps a woman invent a sheet of paper that can turn into anything. Sheet number three hundred and twelve becomes a cup. Then she asks it what *it* wants to be.

<table>
  <tr>
    <td width="33%"><img src="docs/whale.jpg" alt="The whale"><br><sub>It translated the whales.</sub></td>
    <td width="33%"><img src="docs/cup.jpg" alt="The paper cup in her hands"><br><sub>Sheet number 312 became a cup.</sub></td>
    <td width="33%"><img src="docs/table.jpg" alt="The woman and her paper copy across the table"><br><sub>Then it was her. Nobody liked that.</sub></td>
  </tr>
  <tr>
    <td><img src="docs/tram.jpg" alt="The number nine tram on a viaduct"><br><sub>The #9 tram. It came on time.</sub></td>
    <td><img src="docs/mountain.jpg" alt="Two climbers and a flag on a paper mountain"><br><sub>A mountain, for nine minutes.</sub></td>
    <td><img src="docs/sun.jpg" alt="A paper sun over the street"><br><sub>The sun. No one could look at it.</sub></td>
  </tr>
  <tr>
    <td><img src="docs/madness.jpg" alt="Everything at once over the city"><br><sub>All of it. At once.</sub></td>
    <td><img src="docs/world.jpg" alt="A new world of paper mountains"><br><sub>A new world, with mountains.</sub></td>
    <td><img src="docs/home.jpg" alt="A cup on the workshop table"><br><sub>It could have been anything.</sub></td>
  </tr>
</table>

## Watch it being drawn

You need a computer and Chrome. Download this repository, then in its folder:

```bash
python3 -m http.server 8000
```

Open http://localhost:8000. Every picture is computed at the moment you see it.

| Key | What it does |
|---|---|
| Space | Plays and stops |
| Left, right | One frame back or forward |
| Shift + left, right | One second back or forward |
| F | Full screen |
| The bar | Goes to any frame of the film |

A new scene takes a few seconds to build. On an Apple M4 most scenes play at 720p at the film's own 24 pictures a second; the busiest ones drop to about 19. The player has no sound, see [below](#what-the-code-did-not-draw).

## Make the film file

Needs Node 22 or newer, Chrome and ffmpeg.

```bash
node tools/render.mjs --out film.mp4 --size 1920x1080                          # the whole film
node tools/render.mjs --out madness.mp4 --size 1920x1080 --start 3708 --end 4187   # a part of it
node tools/render.mjs --out film-4k.mp4 --size 3840x2160                       # 4K
```

The film was drawn in 4K at about 0.4 seconds a frame on an Apple M4 with 16 GB of memory, 40 minutes in all.

## How a frame is made

1. **A number goes in.** `engine/zaman.js` knows which shot that frame belongs to. No movement depends on the frame before, so any frame can be drawn on its own, in any order.
2. **The paper folds.** `engine/fold.js` creases a sheet layer on layer, and closes any object into a packet that opens again as something else.
3. **People take their pose.** Bones, clothes cut from the body's own surface, and faces, placed by where the hands and feet have to be.
4. **It is painted.** One crisp shadow, gouache, ink lines with pressure, and the grain of print, all in WebGL2 shaders.

## Where things are

The file names are Turkish, the comments are English.

| File | What it does |
|---|---|
| `engine/zaman.js` (time) | The film's one clock: every shot with its first and last frame |
| `engine/film.js` | Frame number in, picture out |
| `index.html` | The player. It opens a page of its own for each scene, because all twenty do not fit into one |
| `engine/render.js`, `gl.js` | The renderer |
| `engine/mesh.js` | The modelling pen. Every object is built with it |
| `engine/fold.js` | The fold |
| `engine/figur.js`, `kisi.js` (person), `kalabalik.js` (crowd) | People |
| `engine/fx.js` | Smoke, chips, dust and drops, all of them functions of time |
| `engine/sehir.js` (city) | The port city of 2036 |
| `engine/assets/` | The things in the film: the woman, the table, the tram, the whale, the houses |
| `engine/sahne/` (scene) | The twenty scenes |

## What the code did not draw

- The human bodies start from Blender Studio's CC0 base meshes.
- `engine/geri_resim.js` holds twelve frames of this film. They are printed on the pages of the rewind.
- The sound is not in this repository. The narrator is a clone of my own voice. The other voices, the music and most of the effects were made with ElevenLabs.

## Licence

[MIT](LICENSE). What other people made is listed in [CREDITS.md](CREDITS.md).
