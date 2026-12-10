<picture><source media="(max-width: 700px) and (prefers-color-scheme: dark)" srcset=".github/header-narrow-dark.svg"><source media="(max-width: 700px)" srcset=".github/header-narrow-light.svg"><source media="(prefers-color-scheme: dark)" srcset=".github/header-wide-dark.svg"><img src=".github/header-wide-light.svg" width="100%" alt="Rakugaki. A fighting game where every attack is a brushstroke of ink."></picture>

**[Play in the browser](https://rakugaki-game.vercel.app)**

![The Rakugaki title screen](.github/duel.jpg)

Rakugaki is a one on one fighting game where you attack by drawing. Each spell is a brushstroke you draw with the mouse or a finger, and the game recognises its shape.

There are six spells. Wind, fire, water, lightning, earth and a shield. Your ink is also your health, and the first player to win two rounds wins the duel.

You can play against the computer, practise without a timer or play online with a friend using a room code. The name means scribble in Japanese.

## Built with

Canvas and JavaScript, with its own brush engine and stroke recognition. The game is a single HTML file. Online play uses a Cloudflare Worker that connects the two players.

## Run it

```bash
node build.mjs
```

Then open `dist/index.html`. You only need Node 18 or newer. For online play, deploy `relay/worker` with `npx wrangler deploy`.

## How it was made

I designed the game, its spells and its look. The code was written by AI coding agents working from my instructions. I reviewed what they produced, set the checks it has to pass and tested it before publishing. Code comments are in Spanish.

This repository is a public snapshot. Development happens in a private repository, so the history here starts at the published version.

## Licence

No licence yet, so all rights are reserved.

Made by [Michael Cebral](https://mcebral.com) in Lugo, Galicia.
