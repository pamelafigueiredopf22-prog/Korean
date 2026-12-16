# Idea slate

Scored by the critic agent (0-10). Production order: S03, P02, S02, P05, S04, P06, S01, P07

## S03 · Peeling the factory film off a glossy slab (Object Spa, 22 s) · score 8.2 · KEEP

A thick, unbranded, lacquered gradient slab (coral to violet, piano-gloss) wrapped in a slightly cloudy, bubbled protective film. A tab is lifted and the film peels off diagonally in one slow sheet, revealing flawless mirror lacquer reflecting the studio.

**Beats**
- 0-3 s: a corner tab is already lifted and the film is just separating
- 3-9 s: a slow diagonal peel: the film arcs up and the reflection snaps from blurry to crisp across the peel line
- 9-12 s: a trapped air bubble pops loose at the peel front
- 12-16 s: the film comes away, slides off-frame and the slab gleams; a highlight sweeps across
- 16-19 s: two soft knuckle-free taps with a wooden dowel on the lacquer (crisp tap trigger)
- 19-22 s: a new film floats down and settles over the slab (reset)

**Sounds**
- film peel (crackling tack ticks with rising density as speed increases, low rustle)
- small bubble 'tick' release
- rubbery film flap as it lands
- two soft wooden taps on lacquer (modal, low-passed at 6 kHz)

**Camera:** Low 12-degree angle at 85 mm equivalent, the reflection clear. Focus tracks the peel line.

**Hook:** Frame 1: a corner of film lifted on a glossy slab, with the cloudy film versus mirror contrast.

**Loop:** The film settles back onto the slab in the frame-1 position, with its tab lifted.

**Why satisfying:** A peel in one piece, a fuzzy-to-crisp reveal of a perfect surface, and the 'new thing' completion feeling.

**Critic problems:** a satisfying 8 (a one-piece film peel with a blurry-to-crisp reveal is a proven trigger) | b feasibility 9 (plane plus cylindrical roll deformation, no transmission, fast render) | c sound 8 (tack micro-ticks and rustle are easy to synthesize; the taps are the only clicky part) | d originality 8 | e policy 9 (stylized object, no disclosure needed). Risks: a flat mirror slab with an empty env looks like cheap CG. One peel spread over 22 s is thin, and beats at 16-22 s are padding. Tapping on lacquer is close to the misophonia 'tap' list if repeated.

**Critic fixes (must apply):** Cut to 15-17 s and use it as the short-length A/B test. Put real structure into the PMREM env (two softboxes, a window-grid card, a floor edge) so the reveal reflects something readable, and add a faint orange-peel normal map to the lacquer so it is not a perfect CG mirror. Give the film real character: 0.3 roughness, slight milky alpha, 6-10 trapped air bubbles as small refraction-fake discs that flatten as the peel front passes, and a slight wrinkle at the lifted edge. Add a second beat: a second, inner film layer with a printed peel arrow, or an embossed brass inlay revealed under the film. Keep at most 2 taps, each a wooden dowel at 6 kHz LP with a different pitch. Peel tick density must follow peel speed from the timeline.

## S02 · Lint-rolling a dusty velvet cushion (Object Spa, 22 s) · score 8 · KEEP

A plush emerald (or dusty-rose) velvet cushion covered in lint, crumbs and pet-like fluff. A clear lint roller makes slow passes: each stroke leaves a rich, perfectly clean stripe with a shifting velvet sheen, and the roller sheet visibly fills with fluff. Between passes a sticky sheet is peeled off.

**Beats**
- 0-3 s: the roller is mid-stroke, already halfway down the first stripe, the clean strip contrasting with the lint
- 3-8 s: strokes 2 and 3 in alternating directions, the velvet sheen flipping light and dark with the nap direction
- 8-11 s: the full sticky sheet is peeled off the roller in a slow tacky tear
- 11-16 s: final strokes clear the last patches; the camera reveals the whole cushion perfectly clean
- 16-19 s: one slow brush with the nap to swirl the sheen into a final pattern
- 19-22 s: lint drifts back down onto the cushion (stylized reset)

**Sounds**
- sticky roller crackle (tacky micro-ticks, low-mid focused, rhythmic with rotation)
- soft velvet brush (low noise, 200 Hz-2 kHz)
- long tacky sheet peel
- deep cushion 'fwump' on pressure

**Camera:** Overhead at 70 degrees, 60 mm equivalent, so stripes read clearly. One low 10-degree macro of the roller nap.

**Hook:** Frame 1: a half-clean stripe across a dusty velvet cushion, roller mid-stroke.

**Loop:** The lint resettles into the identical pattern of frame 1, with the roller back at its start.

**Why satisfying:** Visible progress stripes, a clear before/after contrast, a tacky crackle (crisp sound), and pattern from nap direction.

**Critic problems:** a 8 (visible progress stripes, clean before/after, tacky crackle) | b 8 (lint is instanced fibres culled under the roller footprint; the cushion press is a mild vertex dent) | c 8 (roller tack crackle locked to rotation is very synthesizable) | d 8 | e 9. Risks: velvet nap flipping needs more than the MeshPhysicalMaterial sheen parameter, and a plain sheen looks like felt or plastic. A low-poly pillow shape reads as a cheap asset. 'Crumbs' plus 'pet fluff' can read as dirty or gross. The 'lint drifts back down' reset looks cheap if it is slow.

**Critic fixes (must apply):** Drive a nap-direction texture (canvas, painted along each roller and brush stroke) into both the sheen color/roughness and a tangent-ish normal tilt, so stripes flip light and dark with direction. This is the whole look, so prototype it first at 540x960. Model a proper cushion: puffy SDF-like shape, piped seam, 1-2 cm corner tufts, and a 2K fabric weave normal map. Dirt is lint, short pale fibres and a few hair-like threads only, no crumbs. Show the roller sheet visibly filling (texture transfer) with a tacky peel of the full sheet as the mid payoff. Keep the reset under 1 s (one puff of lint settles) or use an exact-frame hard loop. Keep sub-200 Hz 'fwump' centered.

## S04 · Brushing years of dust out of a carved wood tile (Object Spa, 24 s) · score 7.9 · KEEP

A carved walnut tile with a geometric rosette relief, every groove packed with pale grey dust. A soft goat-hair brush sweeps in slow strokes; dust lifts out of the grooves in puffs and the dark wood emerges. A final oil wipe makes the grain glow.

**Beats**
- 0-3 s: the brush is mid-stroke, the first groove already half clean
- 3-9 s: radial strokes clear the rosette section by section, dust curling off in soft puffs
- 9-13 s: a stubborn deep groove gets a wooden pick that lifts a compacted dust 'string' out in one piece
- 13-18 s: an oil cloth sweep: the wood deepens in color with a wet sheen spreading
- 18-21 s: an overhead reveal of the gleaming rosette
- 21-24 s: dust re-settles from above, filling the grooves (reset)

**Sounds**
- soft bristle brushing (low-centroid filtered noise, the stroke panned binaurally left to right as the brush moves)
- tiny dust puff breaths
- the pick scraping a groove (thin and soft, low-passed)
- oil cloth smooth wipe

**Camera:** Starts at a 30-degree angle, close at 90 mm equivalent, moving to overhead for the reveal.

**Hook:** Frame 1: a brush halfway through a dusty groove, dark wood showing under the stroke.

**Loop:** Dust settles back into the grooves, matching frame 1, with the brush at its start pose.

**Why satisfying:** Brushing is a top ASMR trigger; a pattern emerges from grime; and the completion of a symmetric rosette gives the 'just right' feeling.

**Critic problems:** a 8 (brushing is the strongest no-voice trigger, plus a symmetric pattern emerging) | b 8 (dust is an erase mask on canvas albedo, height and roughness; the relief needs real displaced geometry) | c 9 (the best binaural brush showcase) | d 9 | e 9. Risks: a carved relief made from a normal map only looks flat at 90 mm macro. A dust 'string' pulled from a groove can read as hair or lint from a body. Dust puffs as additive sprites look like smoke.

**Critic fixes (must apply):** Use a 768x768 displaced grid (or extruded SVG rosette with bevels) so grazing light shows real relief and AO. Generate the rosette procedurally and vary it per episode. Dust needs a lighter albedo, raised height and higher roughness, and must sit IN the grooves (mask = cavity map times noise) so cleaning follows geometry. Replace the dust 'string' with a compacted dust plug that pops out whole and crumbles. Dust puffs: 200-800 alpha-blended (not additive) grey-beige motes with gravity, not plumes. Oil wipe: animate roughness 0.7 to 0.25 and darken albedo along a wipe mask with a soft wet leading edge. Pan the bristle noise with the brush x position via ITD and ILD, 1 sweep per 2 s maximum.

## P02 · Sugar glass tiles meet a heavy roller (Slow Press, 22 s) · score 7.6 · KEEP

A row of 7 thin translucent sugar-glass tiles in a pastel gradient (coral to lilac) lies on dark walnut. A heavy knurled steel roller rolls slowly across them, crushing each into glittering shards in sequence. The rhythm is pitched upward from tile to tile, a quiet 'scale'.

**Beats**
- 0-2 s: the roller is already pressing the first tile, which bows and cracks with a star pattern
- 2-9 s: tiles 2-5 crush one after another, each failing a little differently (star, parallel lines, a clean snap in two, a powdery crumble)
- 9-12 s: before the last tile the roller slows; tile 6 is thicker and holds, bowing visibly
- 12-14 s: slow-motion burst of tile 6 into hundreds of shards catching the rim light
- 14-19 s: tile 7 crushes and the roller exits frame right; the camera pans back over the glittering gradient road of shards
- 19-22 s: a squeegee-like sweep (one stroke) clears the row and fresh tiles are revealed from below (matched reset)

**Sounds**
- brittle crack transients plus modal partials tuned higher on each successive tile (a subtle pentatonic rise)
- granular glass crackle under the roller
- low steel rolling rumble (60-150 Hz, binaural pan L to R following the roller)
- settling shard tinkles, soft and low-passed

**Camera:** Side-on at 10 degrees, 70 mm equivalent, tracking with the roller in a slow dolly. Cut to a 3/4 macro for the tile-6 slow motion. Final overhead pullback.

**Hook:** Frame 1: the roller is already biting into a glowing coral tile, with a star crack appearing.

**Loop:** The sweep reveals a pristine row with the roller back at tile 1 in the same pose, matched to frame 1.

**Why satisfying:** Repetition with variation (each tile fails differently), a rising pitch pattern, rhythmic predictability, a suspense beat when one tile resists, then a big payoff, and a gradient of color.

**Critic problems:** a 8 (repetition with variation, a suspense outlier, a big payoff) | b 7 (thin flat tiles are the easiest fracture case: 2D Voronoi and extrude; the danger is true transmission under SwiftShader) | c 7 (glass cracks are divisive and 'too invasive'; the pentatonic rise risks sounding like a toy xylophone, and it is music by the back door) | d 6 (sugar-glass and glass crushing is a crowded AI-ASMR look) | e 8. Overlaps with P06 (glass) in sound palette.

**Critic fixes (must apply):** Drop the pentatonic scale: pitch follows tile thickness and size only (a ±10% random walk) so it never resolves into a melody. Glass crack: 1-2 ms transient, LP 9-10 kHz, modal partials with a 40-120 ms decay, plus the low 'body' of the tile breaking against walnut (150-400 Hz) so it reads dark and compact. No transmission: use a backlit emissive thickness gradient, fresnel env, and an alpha of 0.85-0.9 over the walnut. Pre-generate 4 fracture generators (radial star, parallel lines, clean snap, powder crumble) and cap shards at about 600 per tile plus a sprite sparkle layer. Move away from the glass-fruit look: make the tiles frosted and colored (boiled-sugar candy panes with tiny trapped bubbles), not clear crystal. The roller rumble pans L to R but sub-150 Hz stays centered.

## P05 · Pastel chalk sticks vs a slow steel stamp (Slow Press, 24 s) · score 7.2 · KEEP

Eight pastel chalk sticks stand upright in a ring like little columns. A circular satin-steel stamp descends and crushes them, each snapping then powdering into soft colored dust that blooms outward in a gentle plume, leaving a perfect pastel rosette pressed on the dark slate.

**Beats**
- 0-3 s: the stamp is just touching the tops and two sticks already show hairline cracks
- 3-8 s: sticks snap one by one in a clockwise sequence, each in two or three pieces
- 8-11 s: slow motion as the stamp drives the stubs into powder and a soft dust plume billows out sideways
- 11-17 s: the dust settles in slow swirling curls and the camera rises to overhead
- 17-21 s: the stamp lifts and reveals a sharp pastel rosette printed on the slate (the 'reveal')
- 21-24 s: a new ring of chalk rises from slots in the slate (reset)

**Sounds**
- dry chalk snap (short noise burst plus 2-3 low modal partials, dark)
- powdery crumble (soft granular, low-passed at 5 kHz)
- soft 'fff' dust puff (lowpassed noise breath, binaural spread wide)
- steel stamp tap and settle thud

**Camera:** Low 8-degree angle at 90 mm equivalent, the ring centered. Rise to overhead for the rosette reveal.

**Hook:** Frame 1: the steel stamp touching eight pastel columns, a crack already running down one.

**Loop:** The new chalk ring rises to exactly the frame-1 heights and the stamp returns to contact.

**Why satisfying:** Clockwise repetition, sequential snaps, soft dust as a calming counterpoint, and a symmetrical rosette as the 'just right' completion image.

**Critic problems:** a 8 (clockwise sequence, crisp dry snaps, a rosette completion image) | b 5 (a 20-40k-particle soft dust plume at 1080x1920 is huge overdraw under SwiftShader and is the most likely thing to look like smoke or fire) | c 8 (chalk snap is the ideal dark, compact crisp sound) | d 8 | e 9.

**Critic fixes (must apply):** Make the plume small and heavy: chalk dust falls and hugs the slate. Use about 3-6k alpha-blended pastel motes with gravity, drag and a little curl noise, plus at most 6-10 large low-opacity sprites rendered at half resolution and composited. The payoff is the rosette, not the cloud. Model the sticks with chamfered ends and a fine porous normal map. Snap = 2-3 pieces via a precomputed slanted cut plane per stick, each with a different angle. The rosette decal should show stamp texture (concentric machining rings printed in powder). Vary dust color per stick so the rosette reads as an 8-color mandala. Reset by stamp lift plus one sweep of a soft brush, not 'sticks rising from slots', or use an exact hard loop.

## S01 · Peeling a dried clay mask off a ceramic vase (Object Spa, 24 s) · score 7.2 · KEEP

A pale glazed ceramic vase is coated in a dried sage-green clay mask. The mask cracks into satisfying plates as it dries, then a wooden spatula lifts one edge and peels the mask away in large curling sheets, revealing glossy blush glaze underneath.

**Beats**
- 0-3 s: the mask is already on the vase, drying, with a crack network spreading across it in time-lapse
- 3-7 s: the spatula slides under an edge and lifts with a crisp crackle
- 7-12 s: a large sheet peels away in one piece, curling as it goes, revealing glossy glaze with a highlight sweep
- 12-16 s: smaller plates flick off one by one with tiny crackles
- 16-20 s: the last stubborn patch is scraped clean and the camera orbits the gleaming vase
- 20-24 s: the mask flows back over the vase (reverse time-lapse), matched to frame 1

**Sounds**
- dry crackle of the crack network (sparse granular)
- tacky peel rip (micro-ticks plus low rustle)
- wooden spatula scrape (filtered noise)
- tiny flake clicks landing (soft, binaural)

**Camera:** 3/4 at 15 degrees, 85 mm equivalent, slow orbit following the peel. Focus pulls along the peel edge.

**Hook:** Frame 1: a crackled clay crust on a vase and a spatula tip already under an edge.

**Loop:** The reverse time-lapse brings the mask back to the frame-1 drying state, matched.

**Why satisfying:** A mask peel in one intact piece (a top spa trigger) without any skin, a dirty-to-glossy reveal, and the 'just right' completion of a clean vase.

**Critic problems:** a 8 (a one-piece mask peel is a top spa trigger, the reveal is glossy) | b 6 (peeling a sheet off a curved vase of varying radius is much harder than a cylinder roll on a plane; a crack network on a curved UV can seam) | c 8 (dry crackle and tack ticks) | d 8 | e 9. Risks: 'sage-green clay crust' can read as mold. The reverse-time-lapse reset looks like a cheap rewind.

**Critic fixes (must apply):** Use a straight-walled cylinder or squat drum vase so the peel is a cylindrical roll in the vase's unwrapped (theta, y) space. Peel vertically from rim down in 2-3 large sheets with real thickness (extruded shell, chalky edge). Make the clay a warm pale grey or terracotta pink with a dry matte micro-normal map, not green. The crack network is Voronoi edges grown over time AND real vertex splits along a few major cracks so plates lift slightly before the spatula. The glaze reveal should be a rich color (cobalt or blush) with clearcoat 1.0 and a highlight sweep. Reset: a brush stroke re-coats, or a 0.5 s blend to frame 1, not a reverse play. Add spa-set dressing (rolled linen towel, river stone, eucalyptus sprig) so the pillar visibly reads as 'spa day'.

## P07 · Five frozen spheres, one stamp: which cracks best? (Slow Press, 26 s) · score 6.9 · KEEP

A 'tier list' of five 6-cm spheres frozen from different impossible ices: clear ice, milky ice with frozen bubbles, a layered rainbow ice, a frosted sugar ice, and a dark 'obsidian' ice. Each is pressed by the same flat stamp and fails in a completely different way.

**Beats**
- 0-3 s: sphere 1 (clear) is already under the stamp, with internal fracture planes appearing and refracting the light
- 3-7 s: clear ice splits into three clean wedges with a deep crack
- 7-11 s: milky ice crumbles into a snowy powder heap
- 11-15 s: rainbow layered ice shears along its bands and the colored discs slide apart
- 15-19 s: frosted sugar ice crunches like a snowball
- 19-23 s: obsidian ice holds, then explodes into glossy black chips in slow motion (the final payoff)
- 23-26 s: all five intact spheres reappear in a line, and the stamp returns to sphere 1 (reset)

**Sounds**
- deep ice crack (low modal partials 150-600 Hz plus transient), the core 'dark compact' trigger
- snowy crunch (granular, low-passed at 4 kHz)
- sliding-disc scrape (short filtered noise)
- sharp glossy chip burst for the finale (bright but brief)

**Camera:** Each sphere in the same 3/4 frame for clear comparison (consistent setup), moving between spheres with a lateral slide-cut. Final wide shot.

**Hook:** Frame 1: a crystal-clear ice sphere under a steel stamp, with fracture planes glinting inside.

**Loop:** Five intact spheres in a row with the stamp back on sphere 1, matched.

**Why satisfying:** Curiosity about 'how will each fail?' (the core crush hook), a comparison format that drives comments ('which was best?'), and varied sound signatures in one short.

**Critic problems:** a 9 (the 'how will each fail?' curiosity is the core crush hook, and the comparison drives comments) | b 5 (5 distinct failure systems plus clear-ice refraction fakes; at 4 s per sphere each failure is rushed) | c 8 (deep ice crack is the ideal dark trigger) | d 7 | e 8 (photoreal ice needs disclosure). It overlaps short #2, which already crushed ice and jelly.

**Critic fixes (must apply):** Schedule it after the fracture, powder and shard modules exist from P02, P05 and P06, so it is mostly reuse. Use 4 spheres, not 5 (drop 'frosted sugar' as too close to milky), at about 5 s each, at 22-24 s. Use the same locked 3/4 frame and lateral slide-cuts as planned. Clear ice: env + fresnel + 2-3 internal crack planes as textured quads with additive glints, no transmission. Obsidian finale: the stamp pauses for 0.6 s with a faint creak, then 0.35x slow motion. Title as a question to drive comments ('Which ice breaks best?').

## P06 · Frosted glass ornaments under a velvet mallet (Slow Press, 25 s) · score 6.8 · KEEP

Seasonal (December): five matte, frosted, unbranded glass baubles in sage, blush and butter sit in a row of shallow cups. A felt-wrapped mallet presses each slowly (not a smash): the shell dimples, crazes, then collapses into curved thin shards, revealing a different-colored glitter core inside each.

**Beats**
- 0-3 s: the mallet is resting on the first bauble, which already shows a crazed spiderweb under the frost
- 3-7 s: bauble 1 caves in with a delicate tinkling collapse and its glitter core spills out
- 7-15 s: baubles 2-4 in quick succession, each core a different color (gold, silver, rose)
- 15-18 s: bauble 5 is mirror-finished and the mallet holds; a long slow-motion hold as it finally gives, with the brightest crack
- 18-22 s: dolly back over the row of glittering colored craters
- 22-25 s: new baubles drop gently into the cups (reset)

**Sounds**
- thin glass crack (bright transient, quick decay, low-passed at 11 kHz) plus a high, soft modal ring
- delicate shard tinkle cascade (low level, binaural scatter)
- felt mallet muffled contact thump
- glitter hiss (very short granular, well under the 300 ms rule)

**Camera:** Side tracking at 12 degrees, 75 mm equivalent, cut to a macro of the mirror bauble reflecting the studio softbox.

**Hook:** Frame 1: the mallet on a frosted ornament with a spiderweb crack spreading under the frost.

**Loop:** New baubles settle into the cups and the mallet returns to rest on bauble 1, matched.

**Why satisfying:** Timely seasonal object, hidden interiors, one-by-one rhythm with a suspense outlier, and delicate crisp sound.

**Critic problems:** a 8 (seasonal, hidden glitter cores, a suspense outlier) | b 6 (curved shards from pre-fractured shells are fine; 50k instanced glitter meshes are not) | c 6 (thin glass is the most divisive sound, and P02 already uses glass) | d 6 (glass-ornament crushing is a common real-press video) | e 8 (photoreal ornaments need the disclosure box ticked). Time-critical: today is 15 Dec, so it must publish by about 22 Dec or not at all.

**Critic fixes (must apply):** Ship by 21-22 Dec, 18-20 s, 4 baubles. Glitter = 5-10k point sprites with a per-point random facet-normal sparkle shader, not meshes. The shell must look matte frosted (roughness 0.6 + white albedo dusting), with the mirror bauble as the only glossy one. Sound must be clearly different from P02: felt-damped, lower (modal partials 300-1500 Hz, LP 8 kHz), a soft crunch plus a glitter 'shhh' under 250 ms, and the brightest crack only on the finale. Schedule it at least 4 days apart from P02 in the same pillar. Cores in non-red, non-pink colors: gold, silver, seafoam, so nothing reads like blood.

## S05 · Scraping rust off a brass sphere (Object Spa, 24 s) · score 6.7 · KEEP

A brass sphere crusted with a chalky teal and orange oxide sits on a turntable. As it rotates, a hardened scraper blade removes the crust in continuous helical bands that curl off as thin ribbons, revealing mirror-bright brass. A polishing pad buffs it to a perfect reflection.

**Beats**
- 0-3 s: the blade is already biting, a bright band starting on the sphere
- 3-10 s: a continuous helical scrape spirals from the equator to the pole, crust ribbons curling off
- 10-13 s: one large crust flake pops off in a single piece (mini payoff)
- 13-18 s: a polishing pad buffs and the reflection sharpens from smeared to crisp
- 18-21 s: the turntable keeps spinning, the mirror sphere reflecting the studio lights
- 21-24 s: oxide blooms back over the surface (time-lapse reset)

**Sounds**
- the scrape (gritty granular, mid band 500 Hz-3 kHz, rhythmic with turntable speed)
- ribbon curl crackle
- crust flake pop (crisp)
- the polishing pad's soft circular buffing hush

**Camera:** 3/4 at 10 degrees, 85 mm equivalent, focus on the blade edge. Cut to frontal for the mirror reflection.

**Hook:** Frame 1: a blade carving a bright brass stripe through crusty oxide.

**Loop:** The oxide regrows to the frame-1 state, the blade at its start position.

**Why satisfying:** A continuous clean stripe (like pressure washing), helical repetition, a grime-to-gleam reveal, and a perfect reflection completion.

**Critic problems:** a 8 (a continuous clean helical stripe plus a mirror reveal) | b 7 (a mask painted along the UV helix is easy, mirror brass needs a strong env) | c 6 (metal-on-metal scraping easily becomes a squeal, misophonia-adjacent) | d 8 | e 9. Physics: scraped oxide crust does not curl into ribbons (that is lathe swarf), and the mismatch reads as fake.

**Critic fixes (must apply):** Crust comes off as brittle flakes and chalky powder (flake instancing plus dust motes), with 1-2 big plates popping off as the mid payoff. Or reframe the tool as a cork/abrasive pad so the stripe is a sanded band. Sound: gritty granular 400 Hz-2.5 kHz, LP 5 kHz, amplitude locked to turntable rotation, with no tonal component above 2 kHz (no squeal). Oxide is chalky teal and rust-orange with a raised height map, never fuzzy green. Increase env detail for the mirror finale. Use it later in Object Spa rotation.

## S07 · Squeegee foam off a frosted tile wall (Object Spa, 24 s) · score 6.5 · KEEP

A wall of 3x3 hazy frosted glass tiles with a dusty film. Pastel foam is spread over them with a soft cloth, then a rubber squeegee pulls one long stroke per tile, each revealing perfectly clear glass with a different colored light behind it (a hidden color grid).

**Beats**
- 0-3 s: foam is already on and the squeegee is mid-stroke on tile 1, clear glass glowing coral behind
- 3-12 s: tiles 2-6, each stroke revealing a new color
- 12-15 s: one tile has a stubborn mark; a second slower stroke gets it
- 15-19 s: tiles 7-9 in quicker succession, the full color grid revealed
- 19-21 s: a final edge wipe, the grid glowing
- 21-24 s: haze and foam fade back in (reset)

**Sounds**
- foam crackle (micro-bubble popping, granular, low-passed)
- the squeegee glide (soft rubber, low and smooth; avoid high squeak)
- the final squeegee 'flick' tick at the end of each stroke
- a soft drip-like tick (careful, very low level)

**Camera:** Frontal at 0-5 degrees, 70 mm equivalent, the grid filling the frame. A slight push-in as it completes.

**Hook:** Frame 1: a squeegee stroke halfway down, foam above and glowing coral glass below.

**Loop:** Foam and haze return to the frame-1 state with the squeegee at its start.

**Why satisfying:** A clean stripe reveal in one stroke, a hidden color grid (layered reveal), repetition with an outlier, and a complete grid as the 'just right' finish.

**Critic problems:** a 8 (a single-stroke squeegee reveal plus a hidden color grid) | b 5 (convincing foam without fluid is hard; a painted foam texture looks flat and cheap) | c 6 (squeegee squeak and drip ticks are harsh or wet risks) | d 8 | e 9.

**Critic fixes (must apply):** Replace foam with a thick frosted haze/condensation layer (canvas roughness and alpha map plus a fine droplet normal map, with instanced micro-droplets only at the squeegee edge). That reads as wet without needing fluid. Or keep foam only as a soft raised displacement bead that the squeegee pushes into a growing ridge at its blade (the ridge is the satisfying part). Squeegee sound: low rubber glide 150-1500 Hz, no squeak, plus a soft 'flick' tick at stroke end. Drop the drip sound. 9 tiles is too many beats: use 6 (2x3) at 20 s with one stubborn tile.

## O01 · Drawing shapes into a velvet pillow with a little brush (Object Spa, 16 s) · owner idea, Dec 16 · BUILT as short-09

Owner, on short-05's closing clothes-brush arc: "at the end, used like a little brush to go over it. And I think that
sounded actually very nice. And you could like do a video using that specific, you know, like do little shapes in a
pillow like that." A little round soft brush draws a big heart, a 5-point star and a crescent moon into a merlot velvet
pillow (bright silvery lifted-pile lines on deep combed nap). Payoff: short-05's walnut clothes brush comes in flat and
wipes the whole pillow smooth in one far-to-near stroke ("little brush draws, big brush erases"), which is also the loop's reset.

**Why satisfying:** the velvet-drawing trend (shapes appear from nothing, then vanish in one wipe), and the soft,
warm brush sound the owner already approved.

**Next variations:** other shape sets (moon + stars, a wave, initials of nothing branded), suede instead of velvet, a
different pillow colour per episode (bottle green, navy, dusty rose).

## P01 · Nine macarons meet a brass plate (Slow Press, 24 s) · score 6 · DROP

A 3x3 grid of pastel macarons (3 colors) sits on honed slate. A heavy brushed-brass plate descends slowly and flattens them as one layer: the shells craze, then shatter, and the cream filling squeezes out between the crumbs in clean ribbons. The interiors are two-tone, a surprise color filling.

**Beats**
- 0-3 s: the plate is already touching the tops and the first shells craze with hairline cracks (decal cracks spread across the canvas texture)
- 3-8 s: the plate keeps descending and the filling begins to bulge out of the sides of all 9 in staggered order
- 8-12 s: slow-motion hold, then the shells fail in a quick cascade from the outer ring inward and fly into crumb particles
- 12-17 s: the plate bottoms out and the filling ribbons extrude in a neat radial pattern revealing the surprise colors
- 17-22 s: the plate lifts with a tacky release and the camera tilts to the flattened 'pressed flower' pattern
- 22-24 s: a fresh grid slides in from off-frame under the plate (matched reset)

**Sounds**
- fine eggshell crackle (high-density granular, bright-ish but short)
- soft cream squelch (band sweep 400-900 Hz)
- low press groan and a 60 Hz body thud at bottom-out
- tacky peel ticks on plate lift

**Camera:** Starts at 15 degrees, 85 mm equivalent, low and close at the grid edge with focus on the front-center macaron. Slow push-in through the press, then a cut to a 90-degree overhead for the radial extrusion reveal, then a cut back to the opening angle for the reset.

**Hook:** Frame 1: the brass plate is in contact with the glossy pastel shells, cracks already starting, and the label 'macarons x brass'.

**Loop:** A new identical grid slides under the raised plate and the plate settles back to the exact frame-1 contact pose. A 10-frame crossfade blends the room tone.

**Why satisfying:** A slow, inevitable descent, precursor crazing, then a sudden cascade failure. Hidden interior color, radial symmetry in the final pattern, and a crisp crackle against near-silence.

**Critic problems:** a 8 (descent, crazing, hidden filling color) | b 4 (photoreal food is the hardest thing to make premium: macaron 'feet', shell texture, cream extrusion via spline tubes will read as toothpaste, and 9 simultaneous extrusions are a lot) | c 7 (eggshell crackle is fine; cream squelch risks a mouth-like wet sound) | d 6 (food under a press is the most-copied press content) | e 7 (needs disclosure).

**Critic fixes (must apply):** Park it until the extrusion module is proven. If revived: 5 macarons in a row (not a 3x3 grid), and the filling as a radially displaced disc whose rim bulges out with a noise-varied edge (not tube ribbons). The ruffled 'feet' are modeled as displaced rings, with a matte micro-crack shell normal map. Squelch must stay below 900 Hz and dry, with no wet clicks.

## P03 · Gummy cubes pressed against glass, seen from below (Slow Press, 24 s) · score 6 · DROP

The camera looks UP through a thick acrylic sheet. Twelve jewel-toned gummy cubes are pressed down onto the acrylic by a matte plate above, and we watch their contact patches spread from below: squares bloom into rounded pads, air pockets get squeezed out, and finally the cubes burst into flattened stained-glass shapes.

**Beats**
- 0-3 s: the contact patches are already small glossy squares on the glass, slightly bulging
- 3-8 s: the patches spread, corners round, and tiny trapped bubbles migrate to the edges and pop out
- 8-11 s: neighbouring cubes touch and merge their boundaries along wavy seams
- 11-14 s: slow motion as two cubes split their skin with a sudden squelch and the colors swirl into each other at the seam
- 14-20 s: full flatten: a stained-glass mosaic fills the frame, lit from behind by the rim light
- 20-24 s: the plate lifts and the cubes spring back toward cube shape (elastic recovery) for the matched reset

**Sounds**
- deep squelch (low resonant sweep 250-700 Hz)
- micro bubble pops (damped chirps)
- tacky suction release at lift (peel ticks plus low 'thup')
- a quiet pressure groan

**Camera:** Locked straight up through the acrylic, 50 mm equivalent, slight 3-degree tilt for parallax. One cut to a 3/4 side view at the burst, then back to the bottom view.

**Hook:** Frame 1: an unusual 'from below' view of glossy jewel squares squeezed against glass, already deforming.

**Loop:** The elastic recovery returns the cubes to the exact frame-1 contact patch size, an exact match.

**Why satisfying:** A new perspective on a familiar crush, the spreading contact area visibly 'yielding', air pockets escaping (completion), colorful merging, and elastic reset.

**Critic problems:** a 7 (a contact patch spreading against glass is genuinely satisfying, and the view is new) | b 5 (2D metaball canvas from below risks reading as a 2D motion-graphic, not premium 3D, and the curl-noise color swirl is a risk) | c 5 (gummy squelch is the closest to the mouth and eating sounds on the misophonia list) | d 7 | e 9. Gummies do not 'burst', and it repeats short #2's jelly crush.

**Critic fixes (must apply):** Revive later as a different material (soft modeling wax or silicone putty cubes, not candy) so it is not jelly again and the sound is dry. Render real 3D soft-body cubes (reuse the #2 deformation) seen through an acrylic plane with a screen-space refraction offset, and add the 2D contact-patch layer only as the glass-contact highlight. Remove the burst; the payoff is the patches merging into a full mosaic, then elastic recovery.

## P04 · A tower of puffed rice cakes under a wooden press (Slow Press, 23 s) · score 5.5 · DROP

Five stacked puffed-rice cakes, toasted beige with a pastel-glazed top layer, crushed by a slow wooden press block with brass corners. Each layer crumbles at a different moment, collapsing in stages, with granular puffs rolling off the edges.

**Beats**
- 0-3 s: the block has just touched the top cake and its glaze starts to craze
- 3-7 s: the top cake compresses and loose puffs pop off its rim and bounce away
- 7-11 s: the second and third layers crack together in a staged collapse, with the tower shortening in visible steps
- 11-14 s: slow motion as the bottom cake fails all at once and a ring of puffs bursts outward
- 14-19 s: the press bottoms out on a dense flat disc, and the camera orbits as the last puffs settle and roll to a stop
- 19-23 s: the block lifts and a new tower rises up (elevator-style reset through the floor)

**Sounds**
- airy crisp crackle (very dense granular, mid band 1-3 kHz, low-passed at 8 kHz)
- individual puff bounces (soft tiny taps, binaural scatter outward)
- wood creak (filtered saw glide, very quiet)
- low compact thud at bottom-out

**Camera:** 3/4 at 20 degrees, 60 mm equivalent, slow 15-degree orbit during the collapse, focus on the contact edge.

**Hook:** Frame 1: the wooden press already crushing the glazed top cake, puffs popping off.

**Loop:** The new tower rises to the identical pose with the block back in contact.

**Why satisfying:** A crisp crunch (the top tingle trigger), staged failure with uncertainty about which layer goes next, and a satisfying scatter and settle.

**Critic problems:** a 7 (crisp crunch, staged failure) | b 4 (puffed rice reads as styrofoam, and thousands of grains piling up with no solver will interpenetrate or float) | c 8 (airy crackle is ideal) | d 5 (rice cakes under a press is a stock real-press video) | e 8.

**Critic fixes (must apply):** Drop for now. Its best asset, the dense airy crackle, can be reused in a non-food, clearly stylized object (e.g. a stack of pastel meringue-like foam discs or chalk-sand pucks) once the granular-scatter module exists.

## S06 · Sugar-scrub polish on a cloudy marble egg (Object Spa, 23 s) · score 5.3 · DROP

A white-and-grey marble egg, dull and cloudy with water spots, gets a spa treatment: a pastel pink sugar scrub is spread on, massaged in circles with a soft sponge (granules rolling and crunching), wiped off, then buffed until the veins glow and the egg is glassy.

**Beats**
- 0-3 s: a dollop of scrub is already on the egg, the sponge pressing into it
- 3-9 s: circular scrubbing, granules rolling and smearing in visible swirls
- 9-12 s: a clean cloth wipe in one sweep reveals a band of polished marble
- 12-17 s: buffing, the veins sharpening and the reflection appearing
- 17-20 s: the egg spins slowly on its stand, glassy
- 20-23 s: water spots and haze fade back in (reset)

**Sounds**
- sugar granule crunch (fine granular, dark)
- soft sponge squish (low band sweep)
- cloth wipe hush
- a gentle tap of the egg settling on its stand

**Camera:** Close at 15 degrees, 90 mm equivalent, the sponge in the upper middle of the frame. Turn to a 3/4 for the buff.

**Hook:** Frame 1: a sponge pressing into pink sugar scrub on a marble egg.

**Loop:** The haze fades back to the frame-1 dull state with a scrub dollop reappearing.

**Why satisfying:** Spa routine (scrub, wipe, buff) without skin, a texture-change reveal, and polish completion.

**Critic problems:** a 7 (closest idea to 'spa day': scrub, wipe, buff) | b 4 (paste smearing by a sponge is effectively a fluid; a decal plus offset textures will look flat) | c 5 (sponge squish and sugar crunch near wet mouth sounds) | d 8 | e 9.

**Critic fixes (must apply):** Replace it with a dry spa treatment that stays in the pipeline's strengths: a marble egg buffed with a polishing compound applied as a dry powder that turns into a haze and buffs off (erase mask + roughness animation), on a spa set (towel, eucalyptus, warm stone). Or a hot-stone tray being brushed and oiled. Keep the 'scrub' idea for when a paste/displacement module exists.
