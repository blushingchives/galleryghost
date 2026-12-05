# Museum guide asset credits

- **Tyrannosaurus rex skeleton**, Smithsonian Digitization Program Office source, CC0 1.0, obtained through [the Zenodo archive](https://zenodo.org/records/21530057). The separate Triceratops was removed, compression decoded, and the skeleton uniformly scaled to 12 m long. Prepared file `Assets/MuseumMedia/TyrannosaurusSkeleton.glb`. Four local narration clips use museum-sourced facts documented in `Tyrannosaurus-Exhibit.md`.

- **The Scream**, Edvard Munch, 1893. Reproduction credited to the National Museum of Art, Architecture and Design under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Resized for the gallery texture atlas. [Source image and attribution](https://commons.wikimedia.org/wiki/File:Edvard_Munch_-_The_Scream_-_NG.M.00939_-_National_Museum_of_Art,_Architecture_and_Design.jpg). Local file: `Assets/MuseumMedia/the_scream.jpg`.
- **Wheat Field with Cypresses**, Vincent van Gogh, 1889. The Metropolitan Museum of Art, public domain image. [Collection record](https://www.metmuseum.org/art/collection/search/436535). Local file: `Assets/MuseumMedia/wheat_field_with_cypresses.jpg`.
- **Suit Male guide**, Quaternius Ultimate Animated Character Pack, CC0 1.0. [Pack](https://quaternius.com/packs/ultimatedanimatedcharacter). Original filename `Suit_Male.gltf`; local filename `Assets/MuseumMedia/MuseumGuide.gltf`. License text retained beside the model.
- **Gallery source**, CC0 starter gallery downloaded during preparation; retained at `Assets/MuseumMedia/gallery.glb` for optional later use. [Source page from plan](https://3dassets.dev/assets/art-gallery-and-exhibition-rooms-two-roo-1bc77295-starter-scene). The selected demo uses the built-in room instead.
- **Button icons**, Google Material Symbols, imported through Lens Studio IconSelector. [Apache License 2.0](https://www.apache.org/licenses/LICENSE-2.0). Local files under `Assets/Icons/`.
- **Narration and preset Q&A**, 15 prerecorded clips generated with OpenAI’s Speech API using `gpt-4o-mini-tts` and the Ballad voice. The hackathon Lens plays the bundled WAVs in `Assets/MuseumSource/museum-voice/media/`. [Recording scripts and voice instructions](../../plan.md)
- **Interaction sound effects**, synthesized locally from the CLAD build-sfx algorithmic engine. No sampled recordings. Files: `Assets/GeneratedSFX/MuseumButtonClick.wav` and `MuseumEngaged.wav`.

## Backend preparation

The two n8n imports remain unpublished and require the user's header-auth credentials. No provider keys are embedded. The Interactions payload and model IDs were checked against [Google's current speech guide](https://aistudio.google.com/docs/speech-generation) and [Gemini 3.5 Flash-Lite model documentation](https://aistudio.google.com/docs/models/gemini-3.5-flash-lite) on 3 December 2026. Live backend operation and latency remain untested.
# David study cast

- *David* by Michelangelo. The prototype uses the Scan the World digitisation attributed to Jonathan Beck on Wikimedia Commons. [Source STL](https://commons.wikimedia.org/wiki/File:David_(Michelangelo).stl) · [Download mirror](https://atelierfigurines3d.com/stl-gratuits?id=wmc-66654183&lang=fr)
- The mesh was simplified to 50,000 triangles, scaled to 2.3 m, and given baked directional shading for the native Interactive Preview. The adapted sculpture is provided under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
- The Galleria dell’Accademia records the original height of 5.17 m including the carved base. [Artwork record](https://www.galleriaaccademiafirenze.it/en/artworks/david-michelangelo/)

