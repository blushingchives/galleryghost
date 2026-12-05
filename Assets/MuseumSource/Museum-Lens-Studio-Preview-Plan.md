# Make the museum feel like a place in Lens Studio

**Success looks like this.** Stand close to Hokusai, ask the recorded Fuji question, then turn until the glasses’ display edge cuts across Fuji. The visitor should still see the entire framed print and wall within the Preview panel. The gold ring should disappear at the display edge. Turning back should reveal the ring on the same spot while the real guide continues its tour.

## Why the current preview clips the museum

The saved scene has **Show In Preview** enabled on **MuseumSimulationController**. Its script shows four groups in the editor: the architecture and bench, each artwork’s visual group, and the dinosaur model. The active camera includes both the museum and the AR layers (combined mask 3). In the Specs display simulation, the simulator composites that camera output into the glasses’ field of view. This explains why a frame and its pointing cue disappeared at the same edge. The browser walkthrough demonstrates the desired appearance with a sample cue. The outstanding work is to demonstrate it with the running Lens in the editor. [Saved Lens scene](../Scene.scene) · [Visibility script](../Scripts/MuseumSimulationVisibility.ts) · [Earlier environment and realism plan](Museum-Environment-and-Realism-Plan.md)

## 1. Prove the full-panel view before changing the scene

1. Open a visible Preview panel in the installed Lens Studio 5.25.1. Start on **Plane**, with the museum visible. Save a full-panel reference image with the glasses framing on. Record the device setting, camera position and panel dimensions so the comparison uses the same view.
2. Test **⋮ → SPECS → Simulate Device Display** off. Snap documents this for inspecting authored colors. Check opacity and panel coverage separately. A brighter painting that still cuts off at the old rectangle fails the coverage test. [Current SPECS Preview guide](https://docs.lensstudio.com/get-started/connect-and-test/preview-lenses-for-specs)
3. If coverage is still limited, test **No Simulation** in the device menu with **Device Override → SPECS** in Preview options. Reset and keep interactive camera movement enabled where available. The older Spectacles guide documents this combination, and the current guide documents the SPECS override. Record the actual menu labels and results in this installation. [Spectacles Preview modes](https://developers.snap.com/spectacles/get-started/start-building/preview-panel) · [SPECS device override](https://docs.lensstudio.com/get-started/connect-and-test/preview-lenses-for-specs)
4. **Proceed only when both checks pass in the same panel.** A framed work must extend beyond the former display boundary while walking and turning. Clicking **Guide me** must start the actual tour, and exhibit selection must play a local narration clip. Capture the full panel and the corresponding runtime event. If neither configuration passes, stop camera work and record which check failed. A camera inside the Lens cannot recover pixels clipped later by the simulator.

## 2. Give only the guide a display boundary

Once the museum can fill the panel, ordinary rendering may also let the guide fill it. If so, prototype two camera passes in an explicit **editor museum preview** mode. Begin with one print and the native Fuji cue; extend to the rest of the room only after the edge test passes.

- **Draw the place first.** Render the existing scenery layer (mask 2) across the full camera output. Reuse the authored gallery, connected hall, bench, original artwork widths of 38.1 cm and 93.4 cm, and 12 m skeleton. Verify the runtime-created artwork faces and imported skeleton children use that layer.
- **Draw the real guide second.** Render the guide layer (mask 1), including its avatar, captions, controls and highlights. Use the same tracked pose, perspective, aspect ratio, clipping planes and render target. Apply a centered camera mask that draws inside the intended glasses rectangle and leaves the surrounding image intact. Derive the rectangle from the baseline framing for the chosen panel size and check it after resizing. Preserve the first pass’s color and depth so the guide can pass behind a wall. Lens Studio documents camera masks, layer selection, render order and depth settings. Their combination in this project needs the visual test. [Camera API](https://docs.lensstudio.com/api/lens-scripting/Camera)
- **Keep one camera in charge of interaction.** Bind the tour’s view camera explicitly and check which camera Interaction Kit uses. The current tour can fall back to finding the first camera in the hierarchy. Adding a render camera must preserve the gaze ray, panel placement and mouse selection. Test that hidden controls outside the display boundary cannot receive a click. [Guide controller](../Scripts/MuseumGuideMain.ts) · [Artwork targets and highlights](../Scripts/MuseumArtworkView.ts)
- **Limit this composition to editor review.** On physical Specs the room, prints and mounted fossil come from the venue. Keep the editor geometry and extra camera inactive there, with the real guide, interaction targets and speech active. Restore the existing camera configuration when leaving editor museum mode.

This approach simulates the visual relationship inside Lens Studio. Registering the museum in the **Interactive Previews** room picker, including supplying simulator depth and world mesh, is a separate capability. The public workflow I could verify documents selecting supplied rooms. If a custom room authoring workflow becomes available, first run the same one-print test with device display simulation on and the duplicate Lens scenery hidden. [Interactive Preview inputs](https://docs.lensstudio.com/develop/foundation/lens-studio-workflow/previewing-your-lens)

## 3. Walk the route and capture the result

| Check | Evidence required |
| --- | --- |
| Hokusai | Capture the complete Preview panel before and after the ring crosses the display edge. Sidestep and return. The print and frame stay continuous and the ring returns to Fuji. |
| Van Gogh | Select by hand or mouse in Preview. Confirm the cue lands on the cypresses from two positions and that interrupting and continuing resumes the narration at the expected sentence. |
| Fossil hall | Walk past the bench and through the doorway. Confirm the skeleton remains visible across the display edge. Play the recorded tail question and check the actual guide, caption and tail cue together. |
| Repeatability | Reset, reopen the preview, and repeat the edge test. Record the working menu settings and a screenshot from Lens Studio so another person can reproduce the result. |
| Rental glasses | At the venue, align the guide to a measured exhibit position and heading, then check a second exhibit. If persistent registration is needed, evaluate a scan made with SPECS Custom Locations. Confirm the visible guide stays aligned while walking and that the device draws no duplicate exhibits. [SPECS Custom Locations](https://docs.lensstudio.com/develop/capabilities/ar/location-and-navigation/custom-locations) |

**Current status:** the configuration test and masked guide pass are proposed. The desktop walkthrough is a visual reference. Sign off the editor milestone only after the Hokusai boundary test and the native tour interactions pass together.
