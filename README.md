# Inside the Reply

A scroll-driven explainer website. As you scroll, one message travels from a laptop into Claude and back: typing, tokens, the context window, the model, thinking, tool use, MCP, other features, streaming, and the reply landing on screen.

Designed and built by **Devlix** with plain HTML, CSS and JavaScript, using [GSAP](https://gsap.com) + ScrollTrigger for the timeline and [Lenis](https://lenis.darkroom.engineering) for smooth scrolling.

> This is an unofficial, independent educational project. It is not made by, affiliated with or endorsed by Anthropic. The demo conversation, the weather and the token numbers are made up for illustration. Facts are checked against the official docs linked at the bottom of the page.

**Live:** https://divine-felix.github.io/inside-the-reply/

## Run it locally

No build step. Any static server works:

```bash
python3 -m http.server 8000
# then open http://localhost:8000
```

## Updating the live site

GitHub Pages serves the `gh-pages` branch. After committing to `main`, run `git push origin main:gh-pages` to update the live page. (Or, in the repo's Settings > Pages, switch the source to `main` and delete `gh-pages`.)

## Files

```
index.html        markup for the stage, every scene, the text version and the footer
css/style.css     all styling, including the phone layout (.world.narrow)
js/chapters.js    the copy for each chapter (one source of truth)
js/main.js        builds the scenes and the scroll timeline
vendor/           GSAP, ScrollTrigger and Lenis (copied in so the site works offline)
```

## How the scroll animation works

This is the part worth understanding, because it's the same trick behind most "scroll to play" sites.

1. **A fixed stage and a tall track.** `.stage` is `position: fixed` and fills the screen. Below it, `#track` is an empty element `1500vh` tall. The track is what you actually scroll; the stage never moves.

2. **One timeline is the whole film.** In `main.js`, `build()` creates a single GSAP timeline. Every scene is a set of tweens placed at a time on that timeline (`tl.to(el, {...}, 8.3)` means "start at second 8.3"). The whole film is about 33 timeline-seconds long.

3. **Scroll position drives the playhead.** `ScrollTrigger.create({ trigger: "#track", start: "top top", end: "bottom bottom", animation: tl, scrub: 0.6 })` maps the scroll position over the track to the timeline's progress. Scroll down, it plays; scroll up, it rewinds. `scrub: 0.6` adds a little smoothing.

4. **Effects that aren't simple tweens use progress objects.** Typing, the streamed reply and the token counter aren't CSS properties, so the timeline tweens a plain object (`st.type` from 0 to 1) and its `onUpdate` writes the text. Because the DOM is computed from the number every time, rewinding works for free.

5. **The "camera dive"** is just the laptop scaled to 9x with `transform-origin` on the screen's centre, while a screen-coloured "portal" fades in. The inside scenes then fade in on top.

6. **A fixed-size world, scaled to fit.** All scenes are drawn in a 1200x760 box (`.world`) and `fit()` scales it to the space available, like a video. On screens up to 900px, `gsap.matchMedia()` rebuilds the timeline with a portrait 760x1000 world, and the CSS under `.world.narrow` rearranges the scenes.

7. **Accessibility.** The same chapter copy renders as a normal article (the "Text version" button, and the `#text-version` section after the film). Visitors who set "reduce motion" get the text version first and can opt into the animation.

### Reusing it for a client

- Change the copy in `js/chapters.js`.
- Replace a scene's markup in `index.html` and its tweens in `build()`.
- To change the pacing, change the times in `build()` or the track height in CSS (`.track { height: 1500vh }`): taller means slower.
- To use a real video instead of drawn scenes, put a `<video>` in the stage and set `video.currentTime = progress * video.duration` in the ScrollTrigger's `onUpdate` (encode the video with frequent keyframes, or use an image sequence on a canvas for the smoothest result).

## Design

Storyboard frames, colour variables and the caption component are in the Figma file "Inside the Reply · Claude scroll explainer storyboard".

## Sources

- [Glossary](https://platform.claude.com/docs/en/about-claude/glossary)
- [Context windows](https://platform.claude.com/docs/en/build-with-claude/context-windows)
- [How tool use works](https://platform.claude.com/docs/en/agents-and-tools/tool-use/how-tool-use-works)
- [What is the Model Context Protocol?](https://modelcontextprotocol.io/docs/getting-started/intro)
- [MCP architecture](https://modelcontextprotocol.io/docs/2026-07-28/learn/architecture)
- [Streaming messages](https://platform.claude.com/docs/en/build-with-claude/streaming)
- [Features overview](https://platform.claude.com/docs/en/build-with-claude/overview)

## Credits and licences

- GSAP and ScrollTrigger: free under GSAP's [standard licence](https://gsap.com/standard-license).
- Lenis: MIT licence.
- Fonts: Inter Tight and JetBrains Mono from Google Fonts (SIL Open Font Licence).
