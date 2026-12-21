# Jingle Bell Jazz

A little Christmas music room that plays a swing Jingle Bells. Play along on the piano, the drums, the bass and a red guitar in the tone you pick, unwrap presents that clap, snap and shake, scratch the record on the wall, and change the view out of the window.

![The room plays: piano and drums, the window turns to the northern lights and fireworks, then the presents, a scratch of the record and a strum](docs/demo.webp)

**[▶ Play it at agentclassroom.dev/art/jingle-bell-jazz](https://agentclassroom.dev/art/jingle-bell-jazz)**: free, no sign-in, nothing to install. Touch, a mouse or the keyboard.

## See it

<table>
<tr><td width="50%" align="center" valign="top"><img src="docs/play.webp" alt="The song starts, then the piano, the drums and a strum of the guitar each light up as they sound"><br><b>Play along</b>: piano, drums, bass and guitar</td><td width="50%" align="center" valign="top"><img src="docs/views.webp" alt="The window goes from a snowy town to the northern lights to New Year's fireworks"><br><b>Change the view</b>: snowy town, northern lights, fireworks</td></tr>
<tr><td width="50%" align="center" valign="top"><img src="docs/presents.webp" alt="The red present claps, the gold one snaps, the green one shakes, the stool knocks and the record is scratched"><br><b>Presents</b>: clap, snap, shake, then scratch the record</td><td width="50%" align="center" valign="top"><img src="docs/phone.webp" alt="On a phone, the tall room: a tap on the window, the next view, the piano keys" width="180"><br><b>On a phone</b>: its own tall drawing</td></tr>
</table>

## What you can do

- **Play the song**: a 1:37 swing Jingle Bells, with a timeline, repeat and volume.
- **Play along**: the piano keys, the drum kit, the bass and the guitar each play in tune with the song, or on their own with it paused. Tap a guitar string or drag across a few; swipe down for a full chord or up for a lighter one.
- **Pick your sound** in **Sounds**: a nylon string, electric or jazz guitar, and a grand, upright or electric piano, from recorded notes.
- **Unwrap the presents**: the red one claps, the gold one snaps and the green one shakes (hold it to swing with the band). The stool is a woodblock, and the record on the wall scratches when you drag it.
- **Tap the room**: the window sends snow, a shooting star or fireworks; tap Santa's hat on the bass, clink the cup, dim the lamp, and pet the cat three times quickly for a meow.
- **Change the view** out of the window: a snowy town, the northern lights, New Year's fireworks over a harbor.
- **Share a jam**: **Share** records what you play over the song from the start, then makes a link. Your friend presses Play and hears the song with your notes, tones and views, at the times you played them, and an optional message.
- **Less motion** is respected: the room holds still, and *Animate the room* in How to play turns it back on.

| Key | Plays |
|---|---|
| Space | Play or pause the song |
| 1 to 8 | Piano notes |
| A S D F B | Drums |
| Z X C | The presents (hold C to shake along) |
| V | The woodblock stool |
| G, Shift + G | Strum the guitar down, up |
| R | Scratch the record |

## How it works

No framework, no modules and no build step: plain scripts, one SVG layer over the drawing, two canvases and the Web Audio API.

```mermaid
flowchart LR
    page["index.html<br/>the room"] --> scenes["scenes.js<br/>where each thing is<br/>on the two drawings"]
    page --> player["player.js<br/>the song is the clock:<br/>buttons, keys, gestures"]
    score["score.js<br/>beats, hits, bass<br/>and melody times"] --> player
    player --> jam["jam.js<br/>the notes you play<br/>(Web Audio)"]
    player --> playroom["playroom.js<br/>the window's views<br/>and taps"]
    playroom --> surprises["surprises.js<br/>tiny ink drawings"]
    guitar["guitar.js<br/>the guitar's strings<br/>(SVG)"] --> player
    samples[("jazz/*-samples*.js<br/>recorded notes")] --> jam
    sounds["sounds.js<br/>the Sounds panel"] --> jam
    song[("jazz/jazz-finale.m4a<br/>the recording")] --> player
    player --> share["share.js<br/>record a jam,<br/>make and replay its link"]
```

- **The song is the clock.** One `<audio>` element plays the recording, and everything else reads its time. `score.js` lists the recording's beats, bright hits and the bass and melody notes in seconds, so the instruments bounce on the beat and a seek moves them with it.
- **Your notes are recorded ones.** `jam.js` plays each piano, guitar and percussion note from real recordings (the `*-samples*.js` banks, 16-bit PCM decoded once on first use) in the tone picked in Sounds, and builds the bass, drums and bells with Web Audio. It picks notes that fit the chord the song is on at that moment, so anything you play is in tune. The recording never goes through it.
- **One drawing, two shapes.** The room is a single painted picture: wide on a laptop, tall on a phone (`jazz/room.webp`, `jazz/portrait.webp`). `scenes.js` holds where each instrument and object sits on each one, and places an invisible button over it, so the room can be played by touch, mouse, Tab and Enter.
- **The window paints behind the glass.** `playroom.js` clips a canvas to the window's glass and draws the outside view there (`jazz/skies.webp` holds the northern lights and the harbor), so snow, shooting stars and fireworks pass behind the mullions and the drums.
- **A jam fits in its link.** `share.js` notes each thing you play as its song time, what it was and which key, packs them into a few bytes each and puts them after the `#` of `for-you.html`, so nothing is stored anywhere. The friend's page plays the song from the start and plays each note again at its time: since a note's pitch comes from the song's chord at that moment, it sounds the same.

## Run it yourself

It's a static page. Serve this folder with a static file server, then open the address it prints:

```bash
npx serve .                     # then open http://localhost:3000
```

`python -m http.server` works too, but the timeline can't jump around the song there: it doesn't answer the range requests a browser seeks with, so the song only plays from the start. GitHub Pages and most other servers do.

## Files

| File | What it is |
|---|---|
| `index.html` | The page, as agentclassroom.dev serves it |
| `for-you.html` | The same room, as a shared jam opens it |
| `jazz/*.js`, `jazz/room.css` | The room |
| `jazz/jazz-finale.m4a` | The song |
| `jazz/*-samples*.js` | The recorded notes each instrument plays, as PCM: their sources are named at the top of each |
| `jazz/room.webp`, `jazz/portrait.webp`, `jazz/skies.webp` | The wide and tall drawings, and the views out of the window |
| `jazz/*.woff2` | The two fonts (`jazz/OFL.txt`) |
| `site/` | The icons the page shares with the rest of the site |
| `docs/` | The clips in this README, recorded from the page as it plays |

## Credits and license

- Code (`*.js`, `*.css`, `index.html`): MIT, in [LICENSE](LICENSE).
- Pictures, music and words: CC BY-NC-SA 4.0, in [LICENSE-ART.md](LICENSE-ART.md), which also lists what others made: the Pacifico and Caveat fonts (OFL) and the tune of Jingle Bells (public domain). The room's drawings were made with an AI image model.

## Part of Agent Classroom

Jingle Bell Jazz is one of the art pieces at [agentclassroom.dev/art](https://agentclassroom.dev/art), next to a free hands-on course on building AI agents ([agent-classroom](https://github.com/leofuxiaohui/agent-classroom)). This repo is copied from the site's source each time the piece changes, so a pull request is applied there by hand. Issues are welcome.
