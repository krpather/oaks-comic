/*
 * THE RIGHTEOUS OAKS: scene data.
 *
 * All on-screen words come from docs/script.md (copied here). If the script changes, update the text below.
 *
 * Art: each scene is one finished 16:9 picture (assets/scenes/sN_bg.webp) with a few transparent cut-outs
 * (assets/scenes/<src>.webp) laid exactly over their spot. The cut-outs' positions come from
 * assets/scenes/manifest.json: { "s1_erik": { "x": left, "y": top, "w": width }, ... } in % of the 16:9 stage.
 * The x/y/w written below are only fallbacks for when the manifest has no entry.
 *
 *   depth = parallax strength (keep cut-outs close to the background's 0.1 so they stay on their spot)
 *   drag  = can be pulled around (springs back on release)
 *   focus = which part of the picture (0-100 across) a portrait phone starts on; the rest is a sideways pan away
 *
 * Bubbles: { on: layerId | null, x, y (% of that layer's box, or of the stage when on is null),
 *            tail: 'bl' | 'br' | 'tl' | 'tr' | 'r', size: 'small' | 'tiny', when: 'enter' | '<event name>' }
 * The (x, y) point is where the tail tip touches. Bubbles are nudged sideways to stay on screen.
 */
window.SCENES = [
  {
    id: 's1', focus: 50,
    title: 'The Brotherhood',
    ref: 'Ecclesiastes 4:9–10',
    verse: '“Two are better than one… If either of them falls down, one can help the other up.”',
    caption: 'Two different personalities. Two matching bakkies. One brotherhood, built over years of faith, friendship and plenty of memories.',
    takeaway: 'Never underestimate the gift of a godly friendship.',
    hint: 'Pull Erik and Donovan apart',
    sky: '#4a8fd4',
    layers: [
      { id: 'bg', src: 's1_bg', depth: 0.1, bg: true },
      { id: 'erik', src: 's1_erik', x: 30, y: 25, w: 20, depth: 0.12, drag: true },
      { id: 'donovan', src: 's1_donovan', x: 52, y: 25, w: 20, depth: 0.12, drag: true }
    ],
    faces: [[31, 13, 8, 17], [60, 13, 8, 17]], // Erik, Donovan (x, y, w, h in % of the picture)
    bubbles: [
      { id: 'b1', who: 'Erik', text: 'Bro, what a journey it’s been!', on: null, x: 37, y: 12.5, tail: 'bl' },
      { id: 'b2', who: 'Donovan', text: 'And we’re only getting started!', on: null, x: 62, y: 12.5, tail: 'br' },
      { id: 'b3', who: 'Donovan', text: 'Mine’s the cleaner one.', on: null, x: 70, y: 27, tail: 'bl', size: 'small' },
      { id: 'b4', who: 'Erik', text: 'Bru… they’re the same bakkie.', on: null, x: 31, y: 28, tail: 'br', size: 'small' }
    ]
  },
  {
    id: 's2', focus: 63,
    title: 'Crossing the Red Sea',
    ref: 'Exodus 14:22',
    verse: '“The Israelites went through the sea on dry ground, with a wall of water on their right and on their left.”',
    caption: 'Some people walk by faith. Others take a Hilux.',
    takeaway: 'When the road ahead looks impossible, keep trusting God. He makes a way.',
    hint: 'Chase the fish · pull the bakkie',
    fishZone: { x: 74, y: 4, w: 22, h: 36 }, // the Keanan-fish stays inside the right-hand water wall (% of stage)
    sky: '#3f8ee0',
    layers: [
      { id: 'bg', src: 's2_bg', depth: 0.1, bg: true },
      { id: 'lifegroup', src: 's2_lifegroup', x: 0, y: 25, w: 20, depth: 0.11, drag: true },
      { id: 'hilux', src: 's2_hilux', x: 2, y: 22, w: 75, depth: 0.12, drag: true },
      { id: 'fish', src: 's2_fish_keanan', x: 80, y: 25, w: 18, depth: 0.12, scale: 0.62 }
    ],
    faces: [[6, 26, 7, 11], [13, 31, 6, 9], [18, 36, 7, 9], [23, 37, 6, 8], [27, 36, 6, 8], [31, 34, 6, 8], [46, 11, 11, 16], [57, 12, 11, 15]],
    faceLayers: [['fish', 0, 0, 60, 100]], // the Keanan-fish moves, so its face is read live from its cut-out
    // order on phones: the camera visits the life group, comes back to the bakkie, then looks at the fish
    bubbles: [
      { id: 'b4', who: 'Life group', text: 'Wait for us!', on: null, x: 11, y: 25.5, tail: 'bl', size: 'small', pan: 22 },
      { id: 'b1', who: 'Danielle', text: 'Babe… Google Maps says ‘turn around’.', on: null, x: 64, y: 11.5, tail: 'bl', pan: 58 },
      { id: 'b2', who: 'Erik', text: 'God Maps says keep driving!', on: null, x: 50, y: 10.5, tail: 'br', pan: 54 },
      { id: 'b3', who: 'Keanan-fish', text: 'Don’t mind me, just passing through!', on: 'fish', x: 45, y: 96, tail: 'tr', size: 'small', pan: 74 }
    ]
  },
  {
    id: 's3', focus: 40,
    title: 'The Walls of Jericho',
    ref: 'Joshua 6:20',
    verse: '“When the trumpets sounded, the army shouted, and at the sound of the trumpet… the wall collapsed.”',
    caption: 'Seven days. Seven laps. One very loud vuvuzela.',
    takeaway: 'Keep listening to God, even when the instructions don’t make sense.',
    hint: 'Tap Erik’s vuvuzela',
    sky: '#2f78d0',
    wallArea: { x: 58, y: 2, w: 41, h: 44 }, // where the camera looks when the wall falls // where the bricks fly from, in % of the stage
    layers: [
      { id: 'bg', src: 's3_bg', depth: 0.1, bg: true },
      { id: 'wall', src: 's3_wall', x: 57.5, y: 0, w: 42.5, depth: 0.1 },
      { id: 'danielle', src: 's3_danielle', x: 30, y: 35, w: 14, depth: 0.11, drag: true },
      { id: 'erik', src: 's3_erik', x: 5, y: 20, w: 30, depth: 0.12, drag: true }
    ],
    hotspot: { on: 'erik', x: 90, y: 16, size: 20, label: 'Blow the vuvuzela' },
    faces: [[3, 15, 9, 15], [19, 4, 9, 16], [45, 23, 6, 8], [50, 26, 6, 8], [56, 27, 6, 8], [62, 26, 6, 8], [73, 28, 6, 8], [80, 30, 6, 8], [88, 29, 6, 8]],
    bubbles: [
      { id: 'b1', who: 'Erik', text: 'They said trumpet. They didn’t say WHICH trumpet.', on: null, x: 28.5, y: 14, tail: 'l' },
      { id: 'b2', who: 'Life group member', text: 'Lap seven, guys! LAP SEVEN!', on: null, x: 47, y: 22.5, tail: 'bl', size: 'small' },
      { id: 'b3', who: 'Danielle', text: 'Erik!!', on: null, x: 9, y: 31, tail: 'tl', size: 'small', when: 'blow', pan: 24 }
    ]
  },
  {
    id: 's4', focus: 24,
    title: 'David and Goliath',
    ref: '1 Samuel 17:45',
    verse: '“You come against me with sword and spear and javelin, but I come against you in the name of the LORD Almighty.”',
    caption: 'Erik left the pistol in the holster. He brought something bigger.',
    takeaway: 'It’s not the size of the challenge, it’s the God who stands with you.',
    hint: 'Pull back the sling and let go',
    sky: '#4f6fb0',
    sling: { on: 'erik', x: 35, y: 2.2 } /* = the sling pouch at ~23%, 6.5% of the picture */, // where the stone sits, in % of Erik's cut-out
    layers: [
      { id: 'bg', src: 's4_bg', depth: 0.1, bg: true },
      { id: 'goliath', src: 's4_goliath', x: 55, y: 5, w: 35, depth: 0.11, drag: true },
      { id: 'erik', src: 's4_erik', x: 8, y: 35, w: 28, depth: 0.12, drag: true }
    ],
    faces: [[27, 15, 10, 16], [72, 4, 11, 18]], // Erik, Goliath
    bubbles: [
      { id: 'b1', who: 'Goliath', text: 'Is that… a SLINGSHOT?', on: null, x: 71.5, y: 15, tail: 'r', pan: 68 },
      { id: 'b2', who: 'Erik', text: 'You’ve got a sword. I’ve got a Name.', on: null, x: 33, y: 14.5, tail: 'bl', pan: 24 }
    ]
  },
  {
    id: 's5', focus: 62,
    title: 'Donovan and the Lion',
    ref: 'Daniel 6:22',
    verse: '“My God sent his angel, and he shut the mouths of the lions.”',
    caption: 'Daniel 6 — Donovan edition.',
    takeaway: 'Stay faithful, even when the circumstances roar.',
    hint: 'Tap the lion',
    donovanAt: 26, // where Donovan is in the background art (% across), for the camera
    lionHint: { x: 22, y: 38 }, // pulsing ring on the lion (% of the lion cut-out)
    sky: '#3a2c24',
    layers: [
      { id: 'bg', src: 's5_bg', depth: 0.1, bg: true },
      { id: 'lion', src: 's5_lion', x: 50, y: 15, w: 40, depth: 0.12 }
    ],
    faces: [[21, 9, 13, 27], [59, 9, 22, 42]], // Donovan, the lion
    bubbles: [
      { id: 'b1', who: 'Donovan', text: 'Shhh. Not today, big guy.', on: null, x: 29, y: 37, tail: 'tl', when: 'shush' },
      { id: 'b2', who: 'Lion', text: '…yes sir.', on: null, x: 59, y: 31, tail: 'r', size: 'tiny', when: 'yessir' }
    ]
  },
  {
    id: 's6', focus: 50,
    title: 'The Armour of God',
    ref: 'Ephesians 6:11',
    verse: '“Put on the full armour of God, so that you can take your stand against the devil’s schemes.”',
    caption: 'Fully kitted. Fully ready.',
    takeaway: 'Stay grounded in His Word, strong in faith and purpose.',
    hint: 'Drag the armour onto Donovan',
    sky: '#5b3f86',
    layers: [
      { id: 'bg', src: 's6_bg', depth: 0.1, bg: true },
      { id: 'armoured', src: 's6_donovan_armoured', x: 23.2, y: 4, w: 69.4, depth: 0.12, hidden: true },
      { id: 'donovan', src: 's6_donovan_plain', x: 41.1, y: 8.5, w: 18.8, depth: 0.12, drag: true }
    ],
    // Ephesians 6:14–17. slot = where the piece snaps onto plain Donovan, in % of his cut-out (centre x, centre y, width, rotation)
    armour: [
      { id: 'belt', src: 'belt', label: 'Belt of truth', slot: { x: 52, y: 42, w: 60 } },
      { id: 'breastplate', src: 'breastplate', label: 'Breastplate of righteousness', slot: { x: 52, y: 27, w: 58 } },
      { id: 'slops', src: 'slops', label: 'Feet fitted with the gospel of peace', slot: { x: 50, y: 96, w: 56 } },
      { id: 'shield', src: 'shield', label: 'Shield of faith', slot: { x: 86, y: 47, w: 50 } },
      { id: 'helmet', src: 'helmet', label: 'Helmet of salvation', slot: { x: 50, y: 0, w: 36 } },
      { id: 'sword', src: 'sword', label: 'Sword of the Spirit, the Word of God', slot: { x: 10, y: 48, w: 20, r: -25 } }
    ],
    faces: [[46, 6, 9, 13]], // Donovan (plain and armoured)
    bubbles: [
      { id: 'b1', who: 'Donovan', text: 'You can never be too prepared, brother!', on: null, x: 45.5, y: 12, tail: 'r', when: 'armed', pan: 42 },
      { id: 'b2', who: 'Erik (off-panel)', text: 'Bro… slops?', on: null, edge: 'right', x: 98, y: 42, tail: 'r', size: 'small', offpanel: true, when: 'armed', delay: 1.2 },
      { id: 'b3', who: 'Donovan', text: 'Feet fitted with readiness, bru.', on: null, x: 45.5, y: 15, tail: 'r', size: 'small', when: 'armed', pan: 42 }
    ]
  },
  {
    id: 's7', focus: 50,
    title: 'The Righteous Oaks',
    ref: 'Isaiah 61:3',
    verse: '“They will be called oaks of righteousness, a planting of the LORD for the display of His splendour.”',
    caption: 'Whatever the next chapter holds, keep growing deep roots in Christ. Keep leaning into Him, trusting His timing and walking in the calling He has placed on your lives.',
    takeaway: null,
    hint: 'Tap the tree for acorns',
    sky: '#6a3d78',
    canopy: { x: 22, y: 4, w: 56, h: 18 },             // where acorns drop from, % of the stage
    saplings: [15, 27, 36, 66, 75, 88], ground: 57,     // where saplings sprout (x %) and the ground line (y %)
    layers: [
      { id: 'bg', src: 's7_bg', depth: 0.1, bg: true },
      { id: 'hilux_left', src: 's7_hilux_left', x: 2, y: 45, w: 22, depth: 0.11, drag: true },
      { id: 'hilux_right', src: 's7_hilux_right', x: 76, y: 45, w: 22, depth: 0.11, drag: true },
      { id: 'erik_donovan', src: 's7_erik_donovan', x: 35, y: 45, w: 30, depth: 0.12, drag: true }
    ],
    faces: [[44, 19, 7, 9], [52, 19, 7, 9], [9, 51, 9, 14], [16, 52, 8, 12], [27, 56, 8, 13], [46, 63, 8, 10], [65, 59, 8, 13], [80, 56, 8, 12], [89, 59, 8, 13]],
    bubbles: [
      { id: 'b1', who: 'Erik', text: 'Three, four years of memories, bro.', on: null, x: 46, y: 18.5, tail: 'br' },
      { id: 'b2', who: 'Donovan', text: 'And plenty more adventures ahead.', on: null, x: 56, y: 18.5, tail: 'bl' }
    ]
  }
];

window.THANK_YOU = 'Erik and Donovan, thank you for the years you’ve poured into this life group. For the prayers, the laughter, the fellowship and the memories. Look around: the saplings growing in your shade are proof of what God did through you. This chapter may be closing, but we can’t wait to see what He has in store for your next one.';
