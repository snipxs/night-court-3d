# Night Court 3D

A 60-second basketball shooting arcade game built by Mopedi Hlongwane with vanilla JavaScript and WebGL. The renderer, camera math, 3D meshes, textures, and ball physics are written from scratch. The game runs as a static site with zero runtime dependencies.

![A trajectory guide lines up a shot, then the basketball arcs through the net for two points.](./assets/gameplay.gif)

## How to play

Press **Start round** and make as many baskets as you can before the buzzer. Each basket is worth two points. Your personal best is saved in the browser.

| Input | Action |
| --- | --- |
| Mouse or touch | Drag up anywhere on the court and release to shoot. Drag farther for more power and angle your drag left or right to aim. |
| Keyboard | Use **←** and **→** to aim, **↑** and **↓** to adjust power, and **Space** to shoot. |

The dotted arc previews the shot. It turns orange when the predicted path goes through the hoop. Use **Sound on/off** to control the swish and buzzer effects.

## Run locally

Open a terminal in the directory containing `index.html` and run:

```sh
python -m http.server 8000
```

Open [http://localhost:8000](http://localhost:8000) in a browser with WebGL enabled.

## What I built

- **WebGL renderer** with custom GLSL shaders, perspective projection, mesh generation, texture mapping, arena lights, and a projected ball shadow.
- **Shot physics** at a fixed 120 Hz, with gravity, rim and backboard collisions, and scoring on a downward crossing of the rim plane. The trajectory guide uses the same simulation.
- **Procedural artwork and sound** generated with Canvas 2D and Web Audio. The arena, court, ball, and backboard textures are generated at startup.

`main.js` handles controls and rounds, `physics.js` simulates shots, and `engine.js`, `shaders.js`, and `math.js` draw the court. `assets.js` and `audio.js` generate the textures and sound.

Run the physics checks with Node.js 22.7 or newer:

```sh
node --test tests/physics.test.mjs
```

## Publish with GitHub Pages

1. Put the extracted files at the repository root so `index.html` sits next to this README.
2. In the repository, open **Settings → Pages**. Under **Build and deployment**, select **Deploy from a branch**, then **main** and **/(root)**.
3. Once Pages publishes the site, copy its live URL and add a **Play Night Court 3D** link near the top of this README.

[GitHub Pages publishing guide](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)
