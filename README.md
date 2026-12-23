# IndieFarmer CrackleHacks

Play it here: https://indiefarmer-game.vercel.app

IndieFarmer is a companion planting game built for CrackleHacks 2026, Plants theme. Some plants are friends and help each other grow. Some plants are enemies and hurt each other. Plant seeds, water them, watch the roots underground, fill orders, earn coins, unlock new seeds, defend the garden, and make the healthiest garden you can.

## Screenshots

![IndieFarmer title screen](screenshots/title.jpg)

![IndieFarmer gameplay](screenshots/gameplay.jpg)

![Underground roots showing plant friends and enemies](screenshots/underground-roots.jpg)

## Tech

- HTML, CSS, and vanilla JavaScript
- Canvas-free DOM and SVG game rendering
- Web Audio API sound effects
- Vercel hosting
- No build step and no login needed to play

## How to play

- WASD or arrow keys: move
- Space: jump
- E: switch seed
- Click: plant, eat, or swing the sword, depending on what Darwin is holding
- F: water nearby plants
- Q: drop one item
- U: underground root view
- J: next line in Mr. Om Nom dialogue
- Drag inventory items to reorganize them, or drag an item out to drop it

Touch controls appear on phones and tablets.

## What is in the game

- 13 plants with friend and enemy pairs
- Underground roots that show friendships, fights, and water sharing
- Quests, orders, coins, a seed shop, and Sackboy guards
- Spring, summer, autumn, winter, day, and night
- Winter dormant plants, vegetable quality stacks, and eating effects
- Enemies, tornado, UFO abduction, wildfire, drought, heatwave, and lightning storms
- Garden health score and a win screen at 90 percent health

## Run it locally

Serve this folder with any static file server, then open the local address in a browser. For example:

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000`.

## Credits

Built by Johnson Huang for CrackleHacks 2026, Plants theme.
Original code and game design by Johnson Huang.
Background and character images supplied by Johnson Huang for personal prototype.
Music and sound effects credited to their original creators, links below.
No copyrighted assets are claimed as my own.

- Background music: https://www.youtube.com/watch?v=UtgHZaq0EGs
- Mr. Om Nom talking sound: https://www.youtube.com/watch?v=QG9inNh1KXw
- Death screen sound: https://www.youtube.com/watch?v=K3kFQHKE0LA

## Plant facts

Companion planting facts simplified for kids from general gardening knowledge:
Radish loosens soil for carrots.
Leek scent helps hide carrots from carrot flies.
Radish ground cover helps suppress weeds near corn.
Corn and eggplant are both heavy feeders and compete.
Crowding same plant causes root competition for water and space.
Growth times simplified: radish 25 days, carrot 70, leek 90, eggplant 80, corn 90.
Sources: Old Farmer's Almanac companion planting guide, Royal Horticultural Society vegetable growing guides.

## AI use honest

AI tools helped with coding assistance, debugging, feedback, and concept images.
I directed the design, supplied references, tested gameplay, and made final decisions.
Plant facts were simplified for a kids game and should not replace real gardening advice.

## License

The original code in this repository is available under the MIT License. See [LICENSE](LICENSE).

The MIT License applies to the original code only. Supplied, third-party, and copyrighted images, characters, music, and sound effects remain the property of their respective owners and are not licensed for reuse.
