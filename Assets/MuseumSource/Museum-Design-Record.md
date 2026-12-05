# AR Museum Guide design record

Updated 5 December 2026, Singapore time. This record consolidates decisions from the project conversation, the Lens scripts, the authored scene, and the earlier plans. Use it for the current design. The older files remain useful for rationale, setup, and historical prototypes.

## Purpose and boundaries

Museums would lend SPECS to visitors as they lend audio guides. Visitors walk through the real venue, look at physical artworks and sculpture, and hear short exhibit stories. The venue supplies the walls, furnishings, lights, artwork, sculpture, and printed plaques. The Lens supplies the animated guide, narration, foot-level controls, and spatial cues. A physical deployment should use the venue's measured layout and real exhibits.

| View | Environment | Interaction |
| --- | --- | --- |
| Lens Studio SPECS 27 Interactive Preview | The custom museum fills the panel as the simulated room. The guide and controls are rendered by the Lens within the simulated display. | Walk and look with the Preview camera. Exhibit recognition checks head direction against the visible face of the simulated QR plaques. |
| Physical SPECS | The visitor sees the venue directly through the glasses. | On-device QR detection supplies an exhibit ID and position. The guide is placed relative to the detected marker. |
| Desktop browser review | A historical visual walkthrough using the staged scene and sample overlays. | Useful for inspecting layout and sightlines. It does not run the native Lens or validate on-glasses interaction and speech. |

The first tests drew the entire room through the Lens camera, which clipped the room at the glasses' display edge. Sunlit Room established the desired relationship between the simulated surroundings and the AR display. Camera masks, No Simulation, and a browser walkthrough were considered along the way. The working editor setup loads a project-local copy of the stock Plane Interactive Preview with a compiled museum mesh and atlas substituted into it. Preview source is `Assets/MuseumSource/NativeMuseum`, with **Interactive** input and **SPECS 27** selected. The packaged environment retains the simulator's original scene and camera controls. The museum source picker may continue to show the stock environment names. [Native preview plan](Native-Interactive-Preview-Plan.md) · [Mesh and atlas mapping](NativeMuseum/merge.cjs) · [Desktop review notes](Desktop/README.md)

The duplicate Lens scenery is suppressed for that preview and for the physical experience. **Simulate Device Display** controls the optical appearance of the guide, whose darker colors can appear see-through. Turning it off lets an editor inspect the authored colors. It does not enlarge the physical glasses' display, and a bright virtual avatar cannot physically block the real room when viewed through an additive display. [Scenery visibility](../Scripts/MuseumSimulationVisibility.ts) · [Snap Preview guide](https://docs.lensstudio.com/get-started/connect-and-test/preview-lenses-for-specs)

## Gallery, exhibits, and lighting

- **Gallery layout.** Two adjoining exhibit areas connected by an open doorway, with a bench, clear walking routes, and room to step back from the Great Wave. The painting room was extended about 1.4 m away from the Great Wave wall. Use the gallery for close study and the sculpture room for viewing from several angles.
- **Artwork scale.** Preserve the subject sizes and proportions. The Great Wave is displayed at approximately 38.1 cm wide with a paper mat and frame. Wheat Field with Cypresses is approximately 93.4 cm wide with a deeper surround. The paintings were deliberately kept at their original sizes when the user noted that they looked small. The room and approach distances were adjusted instead.
- **Sculpture decision.** The initial 12 m T. rex was rotated to show its side on entry, then replaced by Michelangelo's David. The current exhibit is a **2.3 m study cast** on a plinth. The original is about 5.17 m including the carved base. The former 18 × 15 m hall was reduced to roughly 11 × 10 m with a lower ceiling and the doorway preserved. Several scene and audio input names still contain `Tyrannosaurus` even though the active exhibit ID is `michelangelo_david`.
- **Materials and lighting.** Limestone tile and grout, warm plaster, dark trim, track fixtures, framed image textures, and an oak-toned bench establish the museum's scale. The paintings use baked light washes. David has a ceiling fixture, baked sculptural highlights, and a soft pool around the plinth. The tiled grout remains visible through that pool. A prior lighting bug mixed atlas tiles within a wall face and produced sharp diagonal bands.
- **Plaques.** Titles and artists are printed onto physical-style signs in the preview environment. Each plaque is centered as one unit below the painting or over David's stand, with the QR to the right of the text. Printed codes in the real venue should be measured and mounted near their respective exhibit.
- **Asset credits.** The paintings use public-domain Met source images. The guide uses the Quaternius Suit Male rig. David uses the Scan the World digitisation attributed to Jonathan Beck and was simplified to about 50,000 triangles. The earlier Smithsonian T. rex asset remains documented separately. [Asset credits](ASSET-CREDITS.md) · [Room plan](Museum-Room-Prototype-Plan.md) · [Realism plan](Museum-Environment-and-Realism-Plan.md) · [T. rex prototype](Tyrannosaurus-Exhibit.md)

## Tour behavior and controls

| Decision | Current implementation |
| --- | --- |
| Controls | Independent **Narration** and **Q&A** toggles near the feet, visible when the visitor looks down. Both controls draw over room geometry. |
| Session | Exhibit detection and guide movement continue with both toggles off. Narration controls the story audio. Q&A controls the preset question buttons or, in live development mode, speech input. |
| Acquisition | An eligible exhibit must remain selected for **1 second**. The limit is **5 m of horizontal distance** from the QR anchor. In Preview, aim at the front of the simulated QR code. On SPECS, the camera must be able to read the actual QR. |
| Two eligible codes | Favor the code closest to the center of head direction. Codes within **2°** of the best alignment are compared by horizontal distance. If the active code is in that group and within **12 cm** of the nearest candidate, keep it to avoid switching at a near tie. |
| Switching | Changing the favored code for one second replaces the current exhibit and interrupts its story, including where the two radii overlap. The new story starts at sentence one and uses the new QR position for its radius. |
| Leaving and returning | Looking away can leave the current story playing while the visitor stays in range. Crossing outside the **5 m** horizontal boundary for **0.25 s** ends the exhibit. The previous two-second look-away rule and visited-history suppression were removed. Reactivating a departed or replaced exhibit starts its story from the beginning. |
| Ring | The Lens draws a thin AR floor arc at the same horizontal limit used for entry and exit. It appears for the active exhibit. In Preview, it is clipped to the corresponding room footprint. On SPECS it waits for a floor hit from World Query and uses the real floor height. A visitor standing close to the artwork may need to turn and look down to see the boundary. |
| Guide motion and appearance | The guide uses authored stops and waypoints in Preview, with route durations clamped to **1–2 s** when movement is needed. David's guide stop is near the plinth opposite the plaque, with an adjusted approach. On SPECS, the guide is placed directly using the marker pose and visitor direction instead of following the editor's fixed waypoints. The recolor uses a blue suit, cream shirt, and warm skin tone with the original opaque materials. |
| Visibility through walls and sculpture | Preview uses a depth-only mesh derived from the museum geometry. The physical Lens uses a depth-only World Mesh. The controls are explicitly exempt from that depth occlusion, the guide and ring are subject to it. Optional InteractionKit hand visuals were disabled after they produced black hand-shaped patches over David in Preview. |

[Tour controller](../Scripts/MuseumGuideMain.ts) · [Controls](../Scripts/MuseumGuideUI.ts) · [Guide movement](../Scripts/MuseumGuideMotion.ts) · [Floor ring and occlusion](../Scripts/MuseumSpatialOverlays.ts) · [Preview depth geometry](../Scripts/MuseumPreviewOccluder.js)

## QR tracking and venue setup

The QR option was chosen after comparing site scanning, image markers, Snapcodes, and standard QR codes. A flat painting can be registered as an image marker, but a photo of David cannot reliably stand in for a 3D object from multiple sides. Snap's built-in tracker follows one image marker and one Snapcode at a time, so the Lens uses its own multi-code reading to control selection. A scan of a permanent venue remains an alternative for mapping without printed markers. [Snap Marker Tracking](https://docs.lensstudio.com/develop/capabilities/ar/world/marker-tracking)

The camera samples the right color camera at up to about 5 Hz. The bundled jsQR decoder reads standard codes and masks each decoded region to find additional codes in the same frame. The physical square's known size and the camera intrinsics give a 3D position. The current head pose maps this position into the Lens world. The active position is retained during the session so leaving the camera view does not immediately stop the guide. Sustained on-device alignment, reacquisition after tracking loss, and the practical range still require a venue test. [QR camera](../Scripts/MuseumQrCamera.ts) · [Decoder and exhibit IDs](../Scripts/MuseumQrDecoder.ts)

| Exhibit | QR payload |
| --- | --- |
| The Great Wave | `MG:WAVE` |
| Wheat Field with Cypresses | `MG:TREES` |
| David | `MG:DAVID` |

Print the [QR plaque sheet](Markers/Museum-QR-Plaques.html) at 100% on matte stock. The patterned square is **10 cm** wide excluding the quiet border. The physical guide placement currently assumes the code center is **135 cm above the floor**. Keep the QR near enough to the work to fit in the camera view with it. A second plaque mapping to David could cover another viewing approach if needed. **5 m is a software eligibility limit, not a proven QR detection range.** Check legibility at realistic distances, angles, and lighting. The preview occluder and preview QR positions should be updated if the custom venue geometry and plaque locations change.

## Q&A findings across the existing Markdown files

| Document | What it contains |
| --- | --- |
| [AR-Museum-Guide-Plan.md](../../AR-Museum-Guide-Plan.md) | Main implementation specification. Sections 1–4 define interruption, point-and-ask, ASR, exhibit grounding, answer and speech requests, and turn handling. Section 5 documents n8n import, header auth, local/fixed/live checks and latency targets. The appendix contains exhibit facts, workflow templates, speech generation, and the setup program. |
| [ASSET-CREDITS.md](ASSET-CREDITS.md) | Records the exhibit assets and historical n8n imports. The imports were unpublished and required credentials. |
| [Museum-Room-Prototype-Plan.md](Museum-Room-Prototype-Plan.md) | Local test for interrupting Hokusai with the recorded Fuji question, keeping the cue aligned when moving, and continuing the interrupted sentence. Live n8n Q&A was deferred. |
| [Museum-Environment-and-Realism-Plan.md](Museum-Environment-and-Realism-Plan.md) and [Museum-Lens-Studio-Preview-Plan.md](Museum-Lens-Studio-Preview-Plan.md) | Visual and interaction checks for recorded questions, pointing accuracy, and sentence resume. Both reflect earlier tour controls and exhibit choices. |
| [Tyrannosaurus-Exhibit.md](Tyrannosaurus-Exhibit.md) | Historical facts, the canned tail-balance question, target IDs, and local WAV naming. This content explains the T. rex entries still present in the workflow imports. |
| [Native-Interactive-Preview-Plan.md](Native-Interactive-Preview-Plan.md) | Environment packaging and display tests. No Q&A implementation. |
| [Desktop README](Desktop/README.md) | Visual walkthrough and a note to test speech in the native Lens. No backend or visitor Q&A implementation. |
| [AGENTS.md](../../AGENTS.md) and [CLAUDE.md](../../CLAUDE.md) | Project/tooling instructions. No Q&A design. |

### What is already in the code

The Lens has an ASR wrapper with a 750 ms end-of-speech silence setting, final-transcript submission, and callbacks guarded against stale sessions. The tour controller can interrupt narration, accept questions, resolve some local exhibit questions, play recorded responses, highlight a detail, and resume an interrupted sentence. A turn ID and exhibit ID invalidate older responses when the session changes. The judging build exposes independent Narration and Q&A toggles and two prerecorded questions per exhibit. Hands-free ASR remains available as an optional development mode. [ASR](../Scripts/MuseumSpeechInput.ts) · [Tour controller](../Scripts/MuseumGuideMain.ts) · [Exhibit facts and local questions](../Scripts/MuseumExhibits.ts)

The local examples are Fuji for The Great Wave, the cypresses for Van Gogh, and the sling for David. David currently reuses legacy pointing IDs such as `tail` for the sling. Guide placement follows the physical QR on SPECS, but precise physical detail highlighting still needs exhibit-relative alignment and on-site validation.

The optional transport posts question JSON to `museum-guide-ask`, validates the turn and exhibit, and accepts only pointing IDs defined for that exhibit. It posts the accepted answer to `museum-guide-voice`, validates the WAV, and loads it through Remote Media. Both use the `X-Museum-Demo` header and have a 15-second timeout. The source defaults for `webhookBase` and `demoToken` are empty, and the available scene snapshot did not show a configured pair. Keep provider credentials in n8n. The plan names Gemini answer and TTS models as originally proposed, so verify their configured availability when connecting the backend. [Voice client](../Scripts/MuseumVoiceClient.ts)

### Node.js backend

The custom Node.js server lives in the same repository and uses Anthropic's Claude API for live answer generation. Use API credits from the Claude Console organization that owns the server key. Snap ASR still handles transcription and the server receives question text. Bundled narration and fixed answers still play locally. For new answers, the server supports Windows desktop voices or eSpeak NG on Linux. These options require no additional speech API key.

The n8n imports and Gemini configuration above document the earlier approach. The Node server keeps the existing ask and voice endpoints. Fixed mode and the local test suite run without credentials. Live Claude requests still need an API key and an HTTPS deployment for access from the glasses.

### Hackathon judging flow

Look down and turn **Q&A On**, then look at the QR plaque for one second in Lens Studio Preview. Once the guide arrives, select one of the two questions next to him. The Great Wave covers Mount Fuji and the boats, Cypresses covers the trees and the wheat field, and David covers the sling and his stance. **Narration** can stay off.

The judging build bundles 15 hard-coded WAV clips for exhibit narration and preset answers. They were generated before the demo with OpenAI’s Speech API using the `gpt-4o-mini-tts` model and the `ballad` voice. The Lens plays the recordings locally, so judges need no microphone sign-in, server, or provider key. The fixed Q&A is for the hackathon. [Audio generation plan](../../plan.md)

### ASR limitation

Snap’s ASR module runs on the glasses. Desktop Lens Studio Preview can demonstrate the guide, question buttons, answer playback, and visual cues, but live microphone transcription requires testing on a physical device. During development, Lens Studio displayed a sign-in and payment-method verification prompt when speech-to-text was enabled. That prompt was observed in this setup. The judging flow bypasses ASR. [Snap ASR module documentation](https://developers.snap.com/spectacles/about-spectacles-features/apis/asr-module)

The live backend remains in the repo. The `enableLiveQuestions` setting on MuseumGuideMain defaults to off. Turning it on switches the Lens to the development flow below.

### Hands-free Q&A development mode

In a museum deployment, visitors should be able to ask their own questions about the active exhibit and receive dynamically generated spoken answers. The Lens can use Snap ASR for transcription, send accepted question text and exhibit context to the Node.js backend, and play the synthesized answer returned by the backend. Prerecorded narration can still provide a consistent exhibit introduction.

The look-down panel has independent **Narration** and **Q&A** toggles. With live Q&A on and narration off, visitors can browse quietly and ask about the recognized exhibit. Switching Q&A off stops listening while exhibit detection continues. A small listening indicator shows when an active exhibit has opened a speech session. Visitors can ask a question without pressing a button for each turn.

Snap ASR transcribes speech and delivers final text to the Lens. A small TypeScript filter checks question words and information-request phrases such as “how,” “tell me about,” and “explain.” It uses the active exhibit, known detail words, and the last accepted exchange as context for pronouns and follow-ups. It ignores obvious chatter and passes likely questions to the Node server. This reduces backend traffic and Claude usage, while microphone audio still goes to Snap ASR during listening. Rules can miss questions or admit speech addressed to a friend.

After accepting a likely question, the Lens stops listening and suspends any narration. It discards late replies after an exhibit change, a range exit, or Q&A being switched off. When the answer ends, narration can resume from the interrupted sentence if it is still enabled and that exhibit is still active. The current restart-from-sentence-one behavior remains for a return visit after leaving.

See the [Q&A implementation plan](Museum-QnA-Implementation-Plan.md) for the decisions and acceptance cases, and the [server README](../../server/README.md) for configuration. The two-toggle Lens compiles and renders in Preview. Fixed audio, filter behavior, and simulated turn cancellation passed local checks. Real microphone behavior and live provider calls still need end-to-end testing.

## Verification and remaining design work

Preview checks reported during development include the custom room as the full background, physical-style QR plaques and nameplates, David's spotlight with continuous grout, the blue guide outfit, visible floor arc, and Start/Stop drawn in front of a wall when looking down. Synthetic QR frames and simulated tour logic were used during development. Those checks are separate from real camera performance. Validate two-code selection, QR detection range and angle, floor anchoring, occlusion at David and the doorway, and the full interaction loop on SPECS at a venue.

Other backlog items from the conversation include stronger descriptions, better narration audio, and smoother guide transitions. Early suggestions to pause narration when the visitor looks away were superseded by the current distance rule. The local tour remains usable while live Q&A credentials and deployment are pending.
