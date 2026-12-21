# Jingle Bell Jazz

A little Christmas music room that plays a swing Jingle Bells. Play along on the piano, the drums, the bass and a red guitar, change the view out of the window, and tap the record over the piano for a guitar solo.

![The room plays: piano and drums, the window turns to the northern lights and fireworks, then the guitar solo](docs/demo.webp)

**[▶ Play it at agentclassroom.dev/art/jingle-bell-jazz](https://agentclassroom.dev/art/jingle-bell-jazz)**: free, no sign-in, nothing to install. Touch, a mouse or the keyboard.

## See it

<table>
<tr><td width="50%" align="center" valign="top"><img src="docs/play.webp" alt="The song starts, then the piano, the drums and the guitar each light up as they sound"><br><b>Play along</b>: piano, drums, bass and guitar</td><td width="50%" align="center" valign="top"><img src="docs/views.webp" alt="The window goes from a snowy town to the northern lights to New Year's fireworks"><br><b>Change the view</b>: snowy town, northern lights, fireworks</td></tr>
<tr><td width="50%" align="center" valign="top"><img src="docs/solo.webp" alt="The record opens the guitar solo: a piano wheel and a guitar to strum"><br><b>The solo</b>: strum the guitar, slide round the keys</td><td width="50%" align="center" valign="top"><img src="docs/phone.webp" alt="On a phone, the tall room: a tap on the window, the next view, the piano keys" width="180"><br><b>On a phone</b>: its own tall drawing</td></tr>
</table>

## What you can do

- **Play the song**: a 1:35 swing Jingle Bells, with a timeline, repeat and volume.
- **Play along**: the piano keys, the drum kit, the bass and the guitar each play in tune with the song, or on their own with it paused.
- **Tap the room**: the window sends snow, a shooting star or fireworks; pet the cat twice, tap the lights, unwrap a gift.
- **Change the view** out of the window: a snowy town, the northern lights, New Year's fireworks over a harbor.
- **The solo**: tap the record over the piano for a guitar and a wheel of piano keys; **Room** comes back. The guitar visits on its own during its solo in the song.
- **Share a jam**: **Share** records what you play over the song from the start, then makes a link. Your friend presses Play and hears the song with your notes and views, at the times you played them, and an optional message.
- **Less motion** is respected: the room holds still, and *Animate the room* in How to play turns it back on.

| Key | Plays |
|---|---|
| Space | Play or pause the song |
| 1 to 8 | Piano notes |
| A S D F | Drums |
| G | The solo (Esc to come back) |

## How it works

No framework, no modules and no build step: eight plain scripts, one SVG layer over the drawing, two canvases and the Web Audio API.

```mermaid
flowchart LR
    page["index.html<br/>the room"] --> scenes["scenes.js<br/>where each thing is<br/>on the two drawings"]
    page --> player["player.js<br/>the song is the clock:<br/>buttons, keys, solo"]
    score["score.js<br/>beats, hits, bass<br/>and melody times"] --> player
    player --> jam["jam.js<br/>the notes you play<br/>(Web Audio)"]
    player --> playroom["playroom.js<br/>the window's views<br/>and taps"]
    playroom --> surprises["surprises.js<br/>tiny ink drawings"]
    guitar["guitar.js<br/>the solo's guitar<br/>(SVG)"] --> player
    song[("jazz/jazz-room.m4a<br/>the recording")] --> player
    player --> share["share.js<br/>record a jam,<br/>make and replay its link"]
```

- **The song is the clock.** One `<audio>` element plays the recording, and everything else reads its time. `score.js` lists the recording's beats, bright hits and the bass and melody notes in seconds, so the instruments bounce on the beat and a seek moves them with it.
- **Your notes are made live.** `jam.js` builds each piano, bass, guitar and drum sound in the browser with Web Audio (oscillators, noise and envelopes under a soft ceiling), picking notes that fit the chord the song is on at that moment. The recording never goes through it.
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
| `jazz/jazz-room.m4a` | The song |
| `jazz/room.webp`, `jazz/portrait.webp`, `jazz/skies.webp` | The wide and tall drawings, and the views out of the window |
| `jazz/*.woff2` | The two fonts (`jazz/OFL.txt`) |
| `site/` | The icons the page shares with the rest of the site |
| `docs/` | The clips in this README, recorded from the page as it plays |

## Credits and license

- Code (`*.js`, `*.css`, `index.html`): MIT, in [LICENSE](LICENSE).
- Pictures, music and words: CC BY-NC-SA 4.0, in [LICENSE-ART.md](LICENSE-ART.md), which also lists what others made: the Pacifico and Caveat fonts (OFL) and the tune of Jingle Bells (public domain). The room's drawings were made with an AI image model.

## Part of Agent Classroom

Jingle Bell Jazz is one of the art pieces at [agentclassroom.dev/art](https://agentclassroom.dev/art), next to a free hands-on course on building AI agents ([agent-classroom](https://github.com/leofuxiaohui/agent-classroom)). This repo is copied from the site's source each time the piece changes, so a pull request is applied there by hand. Issues are welcome.
