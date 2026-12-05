# Museum environment and realism plan

A visitor turning away from the guide should still see the museum. Walls, artworks, the bench and the T. rex should extend across the entire desktop view, just as a real venue extends beyond the glasses’ display. Only the guide, captions, controls and pointing cues should disappear at the display edge.

## 1. Prove the background before migrating the hall

The open SPECS 27 Preview uses **Plane** as its interactive environment. The project enables four groups of simulated museum objects in the editor and draws them with the Lens camera. That accounts for the print being cut off in the screenshot. Camera layer masks can filter the Lens image. The simulator supplies its surroundings separately. [Current visibility script](../Scripts/MuseumSimulationVisibility.ts) · [Snap’s Specs Preview guide](https://docs.lensstudio.com/get-started/connect-and-test/preview-lenses-for-specs)

1. In a test preview, choose the built-in **Sunlit Room**, hide all four museum groups, and keep **Simulate Device Display** on. Turn until a room feature crosses the display edge. Capture the full panel with the feature continuous and a visible guide cue confined to the display. This establishes the reference behavior.
2. Check for a supported way to author and select a custom *Interactive Preview* in the installed Studio version. The source list exposes six built-in environments. Snap documents room selection, but I could not verify an importer for an arbitrary museum GLB. If a supported route is available, try one wall and the Hokusai print, with the old Lens scenery hidden. Walk sideways and turn through the display edge, then reopen the preview and repeat. A wall that shows parallax, remains opaque and stays visible with the guide hidden passes. [Snap’s preview input documentation](https://docs.lensstudio.com/develop/foundation/lens-studio-workflow/previewing-your-lens)
3. If the wall passes, migrate the full museum to that environment. If the source cannot be authored or the test fails, use a **separate desktop museum walkthrough** for the exact architecture, and a built-in room for native Specs interaction tests. In the walkthrough, draw the opaque museum across the full window, then draw a sample guide cue inside a glasses-sized rectangle using the same camera pose. This allows a visual review of the intended effect. Record native custom-museum preview as an open limitation.

## 2. Assemble the museum and align the guide

| In the physical museum or desktop environment | In the Specs Lens |
| --- | --- |
| Gallery, connected fossil hall, fixed lights, bench, printed wall labels, two framed works, skeleton and mount | Guide and speech, controls, captions, dwell and manual selection, detail cues |
| Visible surfaces that establish size and position | Invisible exhibit targets, detail anchors and guide stops that match those surfaces |

Reuse the authored floor level, doorway and exhibit transforms in centimetres. Export the gallery **as staged**, including the separately authored hall and the artwork faces currently created at runtime. The room GLB alone omits those elements. Keep one placement record for both the surroundings and the guide. After the background passes, skip creating the duplicate artwork meshes and loading their textures in the visitor Lens. Keep hit testing and highlights independent of those visual assets. [Artwork view](../Scripts/MuseumArtworkView.ts) · [Skeleton measurements](Tyrannosaurus-geometry.json)

For a venue trial, measure the physical mounts and align the tour to a known point and heading, then check it at a second exhibit. On the glasses, the venue itself supplies the view. On-site alignment establishes where the guide points.

## 3. Make the scale and materials convincing

| Priority | Change | What to look for |
| --- | --- | --- |
| 1. Gallery lighting | Aim track heads at the two works, give the wall a soft wash, and add contact shadows under the bench and behind the frames. Bake static lighting into the desktop environment where supported. | From the doorway the print catches the eye. From the side, its frame casts a narrow shadow and the paper picks up light from the room. |
| 2. Art at viewing distance | Give Hokusai a recessed paper mat and slim frame, and Van Gogh a deeper canvas surround. Provide a clear approach to roughly 0.8–1 m for the print, with the guide standing to one side. | Mount Fuji becomes legible as the visitor steps closer. Keep the physical sheet at 38.1 × 25.4 cm and canvas at 93.4 × 73.2 cm, width first. Fit each image without stretching and map the detail cue to the same visible image area. [Hokusai at The Met](https://www.metmuseum.org/art/collection/search/39799) · [Van Gogh at The Met](https://www.metmuseum.org/art/collection/search/436535) |
| 3. Fossil hall | Preserve the 12 m scan and its bone textures. Add discreet steel supports where the mount needs them, a low visitor rail, and side lighting across the ribs. Frame a three-quarter view of the skull through the doorway. | The visitor sees the animal’s size against the doorway and rail, can distinguish individual ribs, and can move along its length. Keep the existing guide route clear of the rail. |
| 4. Room finishes | Give the limestone a fine grain and understated joints, add grain along the oak bench slats, and model doorway reveals and skirting where walls meet the floor. Add a modest printed label beside each work. | From bench height, surfaces have thickness and texture. The art remains legible without competing reflections or large floating labels. |

## 4. Review the visitor’s route

- **Doorway and display edge.** Capture a full-panel entrance view and an oblique view with half the Hokusai print outside the glasses rectangle. The entire print and wall must remain visible, including with all Lens visuals hidden. Identify which renderer produced each capture.
- **Both works.** Approach the print, select it by dwell, and interrupt the narration with the recorded Fuji question. Sidestep while its outline is active. At Van Gogh, select manually and check the cue against the cypresses. Continue should resume the interrupted sentence.
- **Fossil hall.** Follow the guide past the bench, through the doorway and along the mount. Check the skull, ribs and tail cues from two angles. Play the recorded tail answer, then resume the tour.
- **Glasses at the venue.** Check that the visitor sees the real exhibits, that a label or wall edge hides the guide where occlusion is intended, and that cues stay aligned as the visitor moves. Desktop captures and a headset walk are separate review results.
