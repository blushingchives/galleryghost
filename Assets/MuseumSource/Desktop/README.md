# Museum desktop review

Run the local server with Node from the project directory.

```powershell
node Assets/MuseumSource/Desktop/serve.cjs
```

Open http://127.0.0.1:8094/MuseumSource/Desktop/index.html in a browser. The entrance, Hokusai, Van Gogh and T. rex buttons move the camera to review positions. Drag the scene to look around and use WASD to move. Turn the guide cue off to inspect the surroundings by themselves.

This desktop renderer uses the staged Lens Studio hierarchy and original gallery mesh primitives, the existing Met image files and the prepared 12 m textured skeleton. It adds exhibit lighting, printed plaques, limestone and oak texture variation, fossil supports and a low visitor rail. The museum fills the window. The sample pointing cue renders through a central scissor rectangle using the same camera. The caption and cue are visual review samples.

Useful capture URLs include `?view=hokusai`, `?view=wheat`, `?view=trex` and `?view=edge`. The edge view positions Hokusai across the simulated display boundary. Automated captures can wait for `window.museumReview.ready`.

The native Specs preview uses Sunlit Room with the museum simulation groups hidden. This gives guide interaction tests a supported environment background. A native custom museum Interactive Preview importer remains unverified. Review the actual tour, speech interruption and sentence resume in Lens Studio and on the glasses.

The snapshot in staged-scene.json records the authored scene when this desktop review was built. Re-export it with VirtualScene read after changing placements and copy the resulting snapshot into this directory. mesh-info.json records each authored visual's original mesh name and local bounds.

Third-party renderer code is Three.js r170 under the MIT license in vendor/THREE-LICENSE.txt. Original museum and fossil attribution remains in ../ASSET-CREDITS.md.
