# World Slices XL: notes

## Delivery folder

The brief left the delivery folder as an unfilled `{{FOLDER}}` placeholder. Everything is delivered in
`/mnt/project-files/world-slices-xl/`, which stands in for that placeholder:

- `world-slices-xl.html`: the single self-contained page (three.js 0.187.0 from jsDelivr via an import map, nothing else external)
- `world-slices-xl.mp4`: the 100 s flight, rendered from that same file
- `stills/`: frames pulled from the finished video
- `NOTES.md`: this file

## What was built

A 4,500 m disc of eight 600 m thick wedges floats over a golden-hour cloud sea. The wedges are pulled apart from the
centre so 30–60 m gaps run between them, and the gaps breathe out to about 90 m and back on a 50 s cycle. In the
opening between the tips, a molten core lights the inner cut faces from below, with embers and heat shimmer. The
undersides are broken rock with hanging roots and drips. Rivers that reach a rim pour off as waterfalls that turn
to mist.

Clockwise from Japan, the wedges are:

| Wedge | Landmark and life | Cut-face secret |
|---|---|---|
| Japan | Fuji, pagoda among cherry trees, tiled town with lanterns and vending machines, shinkansen on a viaduct over mirrored paddies, torii in a lake, bamboo, onsen | steaming hot-spring pocket in ash and lava bands, with bathers and snow monkeys |
| Egypt | Giza pyramids at true size and slope, queens' pyramids, causeways, Sphinx, Nile with palms, feluccas, mud-brick village with minaret, camel caravan, market | painted tomb chamber with sarcophagus and gold |
| Iceland | glacier tongue, black beach with sea stacks and surf, single-drop waterfall, timed geyser, church, turf houses, horses, sheep, puffins, ring road | basalt columns, glowing magma dike and sill, glacier ice in section |
| Brazil | Sugarloaf with cable car from Urca, Corcovado with Lord Kevin dancing on the Redeemer's pedestal at statue scale, rainforest, hillside houses, Copacabana beach, promenade and high-rises, surf | ocean water column with reef, turtles and a turning fish school |
| United States | Grand Canyon strata, buttes and mesas, watchtower, switchback trail with hikers and mules, Colorado River with rafts, condors | real strata below the surface with a theropod skeleton fossil |
| India | Taj Mahal (dome, minarets, arches, inlay), mosque, guesthouse and gateway, charbagh with reflecting pool and cypresses, Yamuna ghats and boats, a dense bazaar town with rickshaws, cows and kites | stepwell cut in half: zig-zag stairs down to green water |
| Australia | Opera House shells, Harbour Bridge with traffic, train and climbers, ferries and sailboats, CBD towers; outback with Uluru, kangaroos, road train and dust, windmill, campfire | harbour water column with fish, jellyfish and a shark |
| Kenya | Maasai Mara grass and acacias, lions with cubs, elephants, giraffes, zebra, wildebeest crossing with crocodiles, hippos, vultures, Maasai village, safari trucks, striped balloons | aardvark burrow in laterite with tunnel, chamber and two aardvarks |

## Key techniques

- **Scale.** Everything is in metres. People, vehicles, boats and animals are true size. Landmarks keep their real
  dimensions where they fit (Great Pyramid 139 m, Taj dome tip about 73 m, Christ 30 m on an 8 m pedestal, Opera
  House shells up to 67 m). Fuji, the Grand Canyon, Sugarloaf, Corcovado and Uluru are compressed like a relief
  model.
- **Wedge space.** Each wedge is modelled in its own local frame, and `l2w`/`w2l` map between local and world space
  using the breathing gap at time t. Everything that moves with a wedge, including the flight path's control
  points, is posed through that mapping.
- **Terrain.** Each wedge has a 4 m polar heightfield with layered ridged noise and erosion channels, baked cavity
  AO, and material blends by slope and altitude. It is split into chunks with three LOD levels, with skirts so LOD
  borders never crack. Up close, the shaders add triplanar detail noise and detail normals that fade in with
  distance.
- **Vegetation and props.** These are static instanced fields bucketed in spatial cells (so frustum culling works),
  with several LOD geometries per kind. LOD levels crossfade with distance-based dithering instead of switching, so
  nothing pops. Foliage sways in the wind in the vertex shader.
- **Life.** People, animals and vehicles are GPU-animated instanced crowds. Walk cycles, gaits, routes and loops are
  evaluated from time in the shader, so any frame can be posed exactly from t alone. Route resets are hidden behind
  terrain or buildings.
- **Cut faces.** A procedural shader builds each country's strata: bands with their own colour, grain and
  roughness; cracks, pebbles, roots and seeps; and rock that darkens toward a faint orange mantle glow. Secrets are
  carved as real cavities (uniform-driven rect and ellipse cut-outs) with true-scale geometry behind them, or drawn
  in the face shader (magma dike, fossil skeleton). Where water meets a face, a depth-tinted water column with light
  shafts, particles and swimming life shows the cross-section.
- **Water.** Rivers, lakes, paddies, sea, muddy and clear pools are separate kinds with Fresnel reflection of the
  sky, depth tint, animated normals, and shore and hull foam. Boats leave wakes.
- **Light and finish.** One low sun with three-cascade CSM soft shadows. The sky shader has the sun disc tamed. A
  height-aware aerial-perspective fog warms toward the sun. Point light from the core. ACES tone mapping. Post chain:
  NaN/clamp guard, restrained Unreal bloom, core heat shimmer, light FXAA-style edge smoothing, film grain.
  `logarithmicDepthBuffer` lets a 2 m close-up and the full-disc overview both render without z-fighting.
- **Flight path.** A natural cubic spline runs through 60-odd keyframes for both camera position and look target.
  Keys can be world points, wedge-local points or points inside a gap, so the path rides the breathing wedges. A
  clearance table (terrain, water and landmark colliders, max-filtered then Gaussian-smoothed) lifts the camera
  wherever it would get closer than 5 m to anything, without breaking smoothness. Bank comes from yaw rate, is
  smoothed, and is clamped well under 15°. Exposure dips smoothly near the core so it never blows out.
- **Determinism.** `renderAt(t)` poses everything from t alone: no wall clock, no accumulated state. The same t was
  rendered in two separate browser sessions and the frames were byte-identical (MD5 match at t = 12.3, 61.7 and
  93.5).

## Live-page controls

- On load: the disc auto-orbits, and resumes after 40 s idle.
- Drag: orbit.
- Right-drag or Shift-drag: pan.
- Wheel: zoom toward the point under the cursor, down to 2 m above the ground. The camera is kept out of terrain,
  buildings and cut faces.
- `1`–`8`: eased flight to Japan, Egypt, Iceland, Brazil, USA, India, Australia, Kenya. The country name shows
  briefly.
- `0`: overview.
- `C`: fly down a gap to the core.
- `F`: free flight. WASD to move, mouse to look, Q/E down/up, Shift for faster, speed scales with altitude, wheel
  sets the speed.
- `T`: guided flight along the video's path (about 137 s). It slows almost to a hover over seven crowds (Japan town, Egypt
  village, Brazil beach, India bazaar and Taj gardens, Australia harbour steps, Kenya Maasai village), turning and zooming
  toward each while the people keep moving at normal speed (`TOUR_HOLDS` in slice-of-life/index.html). It also stops for about five
  seconds at two camera stops: Lord Kevin typing in the Tokyo apartment, and Lord Kevin dancing on Corcovado. The 100 s
  video path is unchanged.
  Any input hands control back.
- `I`: fly to a lit third-floor apartment in the Tokyo town and look in through the balcony door. The camera rides the
  wedge's breathing while you orbit there; panning, zooming or another key lets go.
- `J`: fly to Lord Kevin dancing on Corcovado, where Christ the Redeemer used to stand.
- The hint panel fades after a few seconds. A minimal loader shows while the world builds.
- `G`: graphics quality, cycling Auto, High, Medium, Low. The choice is remembered in the browser; `?quality=low`
  (or `high`, `medium`, `auto`) in the URL sets it too. A small label bottom right shows the tier and fps.

## Rigged characters and animals

About 250 rigged glTF characters and animals (in `assets/`) live alongside the instanced crowds. They walk the same
routes, stand at the same spots and graze in the same herds, so their feet land where the crowds' do: townsfolk in the
towns, antlered elves in Japan, dragonfolk in Iceland, water elves on Copacabana, orcs and apes in Kenya (a few orcs
watch the wildebeest), plus Icelandic horses grazing and galloping, cows and bulls in India and Kenya, donkeys in the
Egypt village and on the canyon trail, Shiba Inus in Tokyo, a husky in Sydney and deer in Japan and the USA.

- People play baked clips from `assets/anims` (walk, idle, belly dance; Kevin's rock dance and typing); animals play
  their own embedded clips (Gallop, Walk, Eating, Idle). Everyone everywhere is clothed: shirt, trousers and shoes are
  painted on the skin texture, and a small shader tints them, so the same file gives several outfits.
- All posing is `mixer.setTime(t)`, so `renderAt(t)` stays deterministic. Characters beyond about 420 m (scaled by the
  tier) are hidden and not animated; Medium shows 60% of them and Low 30%. On the live page they stream in after the
  world appears; render mode waits for them.

## Adaptive graphics quality

The live page starts on High and watches frame times against a 40 fps target. If more than a quarter of the frames
in the last 3 s run slower than about 36 fps, it steps down one tier. It steps back up only when 90% of the frames
over 8 s beat 50 fps, and not sooner than 20 s after a step down; if a step up fails within 20 s, that wait doubles
(up to 10 minutes), so it does not flap. Tab switches and long stalls are ignored, and the first 4 s after load and
2.5 s after each change are not judged.

| Tier | Pixel ratio cap | MSAA | Shadow maps | LOD distances | Bloom |
|---|---|---|---|---|---|
| High | 1.5 | 4x | 2048 | as built | on |
| Medium | 1.0 | off (the edge-smoothing pass stays) | 1024 | 1/1.4 | on |
| Low | 0.75 | off | 1024 | 1/2 | off |

LOD distances shrink through one multiplier (`GFX.lodK` on the CPU, `uLodK` in the shaders) that scales camera
distance for terrain chunks, vegetation fields, crowds and the dithered fades, so the crossfades stay smooth at
every tier. Render mode (`?render=1`) never runs the monitor and keeps the High settings with `uLodK = 1`; frames
at t = 12.3, 61.7 and 93.5 were byte-identical before and after this change.

## Interiors

**The apartment.** One block of the Tokyo town holds a four-storey concrete apartment building (facing +z, wedge-local
about x 1173, z 121). On its third floor a balcony door opens onto a real room: wood floor, desk with lamp, mug,
plant and books, a monitor showing a code editor that fills line by line as he types, keyboard with a soft backlight,
a pink office chair, a bed with a checked duvet and a sleeping cat whose tail flicks, a bookshelf with a maneki-neko,
posters, fairy lights, curtains, and a teru teru bozu hanging on the balcony. The room is its own set of meshes with
a small shader lit only by the desk lamp, the monitor and the fairy lights (positions passed in view space each
frame), so it costs no scene lights. The building's facade is built from boxes laid on the window grid so the real
opening lines up with the painted windows around it.

**Who sits there.** Lord Kevin (`assets/characters/lordkevin.glb`, the user's model with its textures re-encoded as
1024 JPEGs: 1.7 MB instead of 14.6 MB) plays the Mixamo typing clip (`assets/anims/typing.json`, an
`AnimationClip.toJSON` of the FBX: rotations plus the hips position scaled to his metres). The clip is posed with
`mixer.setTime(t)`, so render mode stays deterministic. `APT.SITTER` names the files; `?sitter=<url.glb>` seats
another glTF (origin on the floor below the seat, facing +z, metres, its own `/typ/i` clip), and `?sitter=none`
keeps the built-in placeholder (a girl in a hoodie and headphones who types in bursts and glances out of the window).
If the GLB can't load, the placeholder stays. `APT.view(t)` gives the world-space camera framing used by `I`.

**Every other window.** Window-grid facades (Tokyo, Rio, Sydney homes) and glass office towers now use interior
mapping: each window cell is a box room traced in the fragment shader, with walls, floor (planks or tatami),
ceiling and lamp; on High, a piece of furniture and sometimes a person in lit rooms, and a television flickering in
some dark ones. Offices get strip lights, a desk row and people. It fades back to the old flat glow once a window
is a few pixels wide. Tiers: High rooms with furniture and people, Medium bare rooms, Low the old flat glass
(`uIntQ`). The face seed is snapped to 1/256 before hashing; the interpolated seed's last-bit wobble had been
turning into per-pixel speckle on a few windows.

Determinism: frames at t = 12.3, 61.7 (guided flight) and 9.5 (apartment view) were byte-identical across two
browser sessions.

## Rendering the video

The video is rendered from the delivered `world-slices-xl.html` in `?render=1` mode by `render.mjs` (in this
folder), driving the machine's Chrome with locally installed `playwright-core`. Chrome is headed on an Xvfb
display so ANGLE can use Mesa's GL driver:

    Xvfb :99 -screen 0 3000x1800x24 &
    # chrome flags used by render.mjs:
    #   --use-gl=angle --use-angle=gl --ignore-gpu-blocklist --enable-gpu --disable-gpu-sandbox
    # viewport 2880x1620 (1.5x), deviceScaleFactor 1
    node render.mjs ./render 150 0 1499 &      # two renderers in parallel, each on half the timeline
    node render.mjs ./render 150 1500 2999

For every frame index f = 0..2999 the script poses and draws t = f / 30 (the same code path as
`window.renderAt(t)`, without the two-rAF wait), reads the 2880×1620 drawing buffer back with `readPixels`, and
pipes the raw RGB into ffmpeg. Each 150-frame chunk is downscaled and written as a near-lossless intermediate,
so the render can resume after an interruption:

    ffmpeg -f rawvideo -pix_fmt rgb24 -s 2880x1620 -r 30 -i - \
           -vf vflip,scale=1920:1080:flags=lanczos -c:v libx264 -preset veryfast -crf 4 -pix_fmt yuv444p chunk_NNNN_MMMM.mkv

The 20 chunks are then joined and encoded once:

    ffmpeg -f concat -safe 0 -i list.txt -an -c:v libx264 -profile:v high -preset slow -crf 17 \
           -pix_fmt yuv420p -r 30 -movflags +faststart world-slices-xl.mp4

`ffprobe` on the result reports: h264 High, 1920×1080, yuv420p, 30/1 fps, 3000 frames, duration 100.000000 s,
476,102,261 bytes (about 454 MiB). It was encoded at CRF 17, the brief's upper limit, because the CRF 16 encode (515 MiB) was over the shared project folder's 500 MiB per-file cap. There is no audio stream and
`moov` precedes `mdat` (faststart).

Review: the finished frames were checked as contact sheets at one frame every 2 s across the whole 100 s.
`stills/` holds 12 frames pulled from the MP4: the overview, every country low, the Egypt tomb and India
stepwell secrets, and the core.

## Renderer and performance: plain statement

This machine has no GPU. The page and the video were rendered with **Mesa llvmpipe, a CPU software rasteriser**,
through Chrome's ANGLE GL backend. `WEBGL_debug_renderer_info` reports:

    vendor:   Google Inc. (Mesa)
    renderer: ANGLE (Mesa, llvmpipe (LLVM 20.1.2 256 bits), OpenGL 4.5)

It is not SwiftShader (that was tried first and was slower) and it is not a real GPU. Frames took about 2.3–10 s
each at 2880×1620. **The 40 fps at 1920×1080 on an RTX 4070 Ti target has not been measured and is unverified.**
The scene was built with that budget in mind (chunked instancing, cell culling, LOD crossfades, three shadow
cascades), but a real GPU run is still needed to confirm it.

## Build time

Measured from the brief arriving (16:39 UTC, 8 Dec 2026) to delivery (about 21:35 UTC): **about 5 h of wall
time**. About 2.6 h of that was the final offline render (summed renderer time about 4.6 h across the two parallel
renderers). The rest was building, contact-sheet review and fixing.
