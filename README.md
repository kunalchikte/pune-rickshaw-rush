# Pune Rickshaw Rush

**10 km in Pune takes 33 minutes. Can you beat it?**

A 3D driving game that runs in the browser. You drive an auto-rickshaw from Swargate to Hinjewadi with an IT employee in the back who is late for a meeting. Dodge buses, scooters, potholes and one very relaxed cow.

The 33 minutes is Pune's 2025 average from the [TomTom Traffic Index](https://www.tomtom.com/traffic-index/city/pune/).

## Play

**[Play it now at pune-auto.kunalchikte.in](https://pune-auto.kunalchikte.in)**, on a laptop or a phone.

To run your own copy, open `docs/index.html` in a browser. It is one self-contained file, so no server or install is needed.

| | Laptop | Phone |
| --- | --- | --- |
| Steer | Left / Right or A / D | Arrow buttons |
| Brake | Down or S | Brake |
| Horn | Space | Horn |
| Hide the on-screen display (for recording) | H | |

- **Cutting chai** adds 4 seconds and cheers up your passenger.
- **Close cuts** earn ₹5 each. Crashes and potholes upset the passenger, who will leave if the mood hits zero.
- **Slow down for speed breakers.** They are marked गतिरोधक.
- **Honk** and some vehicles move aside. Buses will not. Honk too much and your passenger complains.

## Change it

```bash
npm install
npm run dev      # http://localhost:5173, rebuilds on every refresh
npm run build    # writes docs/index.html
```

| File | What it holds |
| --- | --- |
| `src/config.js` | Time limit, speeds, zones, traffic mix, patya and passenger lines. Start here |
| `src/game.js` | Driving, traffic, collisions, scoring, and the bot that drives on the title screen |
| `src/world.js` | The city: buildings, Shaniwar Wada, metro, signals, sky and rain |
| `src/vehicles.js` | Rickshaw, bus, scooter, tanker, handcart, people and the cow |
| `src/signs.js` | All lettering, drawn onto one texture |
| `src/audio.js` | Engine, horn and dhol-tasha loop, all synthesised |
| `src/main.js` | Camera, controls, screens and drawing |

## Put it online with GitHub Pages

In the repository, open **Settings > Pages**, choose **Deploy from a branch**, then your main branch and the `/docs` folder.

## Credits

Built by [@kunal.decodes](https://instagram.com/kunal.decodes) with Claude Opus 5.6.

Uses [three.js](https://threejs.org) (MIT) and the [Baloo 2](https://github.com/EkType/Baloo2) typeface by Ek Type (SIL Open Font License 1.1). All models and sounds are made in code. The route is a playful sketch of Pune, not a map, and the shops and offices are invented.
