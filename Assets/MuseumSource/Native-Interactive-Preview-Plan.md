# Custom environment for SPECS Interactive Preview

The museum should serve as Lens Studio’s **Interactive** input, in the same role as Sunlit Room. Switch on the SPECS 27 display simulation. The museum should fill the whole Preview panel as the visitor walks and turns. The running Lens should draw only its guide, controls, captions and cues within the glasses’ display.

Start with one unlit wall, a floor and a flat test print. A single mesh and one texture are enough. Reuse a simple local model or make those surfaces from flat quads. Add the actual gallery and fossil hall after the first background works.

## Evidence from Lens Studio 5.25.1

| Test | Result |
| --- | --- |
| Loaded a project-local copy of the built-in Plane environment using the Editor API | **Passed.** Preview remained in Interactive mode with SPECS 27 selected. A blue-and-yellow replacement floor texture appeared across the panel, including outside the glasses’ display. This proves the loader can use a folder outside the installed scene library. [Screen capture](Custom-Interactive-Preview-Probe.png) |
| Exported the existing MuseumRoom object prefab through `IRuntimeBundleExporter` | **Passed.** The ZIP contained `Content/scene.scn` and compiled meshes and shaders. The prefab scene lacks the camera and navigation nodes found in Plane’s Interactive Preview scene. |
| Asked the same exporter to export the project’s full Scene asset | **No bundle returned.** Use the prefab exporter to obtain a compiled mesh for the first test. |
| Loaded a different 3D mesh as native surroundings | **Pending.** The floor test changed a texture within a stock scene. The geometry substitution below is the experiment that will resolve this. |

Snap documents how to select its supplied rooms. Setting a local path through the Editor API worked in this installation. The source picker may still list only the bundled environments. [SPECS Preview guide](https://docs.lensstudio.com/get-started/connect-and-test/preview-lenses-for-specs) · [Editor Preview API](https://docs.lensstudio.com/api/editor-scripting/LensStudio_Preview) · [Runtime bundle exporter](https://docs.lensstudio.com/api/editor-scripting/Editor.IRuntimeBundleExporter)

## 1. Build a minimal local environment

1. Record the current Preview configuration so it can be restored. Use a visible test preview, or use the main Preview briefly and restore it at the end. Set the test view to **SPECS 27**. Keep **Simulate Device Display** enabled and use the same camera position for comparisons.
2. Copy the entire `InteractiveResources.bundle/Scenes/Plane` directory from the installed Lens Studio folder to a uniquely named scratch folder under `Assets/MuseumSource`. Work on that copy. On this machine the installation is `C:/Program Files/Snap Inc/Lens Studio`.
3. Find the one `Plane.mesh` and the one `Grid_100cm_Neutral_Tex.png` in the copy. Leave `scene.scn`, its camera and navigation nodes, and the existing shader intact. Reproduce the proven texture test if needed by replacing the PNG with a clearly colored pattern at the original dimensions.
4. Import a simple UV-mapped model as an object prefab. If making the test model, use one mesh and one material so the runtime bundle gives one unambiguous mesh file. Bake placement into mesh vertices so it does not depend on an imported parent transform. Use the project’s centimetre coordinates, with the test print about 5–6 m along negative Z from the starting camera. Confirm the imported mesh’s local bounds in Editor API, since auto-scale can be stored on the prefab instance instead of its vertices. Use a conspicuous wall and place the texture on its visible side.
5. Call `Editor.IRuntimeBundleExporter.exportRuntimeBundleAsync(prefab, outputDir)` through ExecuteEditorCode. Treat the returned file as a ZIP even if its name has no extension. Inspect the entries and extract the compiled `.mesh` for the test model. Copy those bytes into the local environment’s `Plane.mesh` slot. The environment’s binary scene will then try to draw that mesh with its original floor material. Use a single texture atlas in the floor PNG slot once geometry works.
6. For each changed file, update its entry in the copy’s `checksum.json`. Keys are paths relative to the environment folder with forward slashes. Values are Base64 of the raw MD5 digest. This encoding was checked against the stock scene and used in the successful texture test. Confirm each referenced file exists and its digest matches before loading the folder.

## 2. Load the folder as the Preview input

Run this through **ExecuteEditorCode**, with `folder` provided via the tool’s `args` as the absolute path to the copied environment directory. Set SPECS 27 using PreviewPanelTool or the Preview toolbar first. The code below is the source assignment that loaded the colored floor.

```ts
const preview = await import("LensStudio:Preview");
const dock = pluginSystem.findInterface(Editor.Dock.IDockManager);
const panel: any = dock.findPanel("Snap.Plugin.Gui.PreviewPanel");
if (Editor.isNull(panel)) {
  return { loaded: false, reason: "Open the main Preview panel first." };
}

const input = new preview.Input();
input.type = preview.StreamType.Interactive;
input.sourcePath = new Editor.Path(String(args.folder));

const config = panel.config;
config.input = input;
panel.config = config;

return {
  source: panel.config.input.sourcePath.toString(),
  type: panel.config.input.type,
  device: panel.device.name,
};
```

Readback confirms the configuration. A fresh Preview screenshot confirms what rendered. Keep the test folder available while Preview uses it. Restore the original source and device when the experiment is finished. Keep generated probe files out of the shipping Lens.

## 3. Test the effect before expanding it

1. For the candidate environment, temporarily disable **Show In Preview** on **MuseumSimulationController** and reset. The Lens’s duplicate visual room disappears and its invisible exhibit targets, guide and cues remain available. Restore the setting after the test if the new background is still experimental. [Museum visibility controller](../Scripts/MuseumSimulationVisibility.ts)
2. Verify the returned Preview source path is the local folder, input type is **Interactive**, and device is **SPECS 27**. Move sideways and turn to check that the wall and print show parallax. Capture the full panel with the print straddling the display edge.
3. Start the actual guide and put a cue on the print, using the Hokusai target if the test print is aligned to it. Turn until the print crosses the edge again. **Pass** when the entire in-frame print stays visible, the guide cue clips at the narrower glasses boundary, and the cue returns to its original position when turning back. Confirm this still works after resetting Preview.
4. If the checkerboard reference worked but the custom wall does not appear, check compiled vertex units, the stock material’s UVs, face orientation, and the camera pose. Compare a fresh control image from the copied Plane folder. If the mesh is incompatible with the stock material or scene, record that result before trying the next packaging route.

## 4. Choose the full museum packaging route from the result

- **If the mesh swap passes**, use a single static mesh and texture atlas for the first museum environment. Bake the room’s transforms and material colors into the mesh and atlas. Match artwork planes and guide anchor positions to the existing Lens. Check the archway, walkable path and skeleton scale before adding detail.
- **If the simple mesh route cannot carry the museum materials or the room does not render**, investigate a scenery-only scene compiled with Lens Studio’s full Lens exporter. The candidate must yield a desktop-compatible `scene.scn` with its resources, a camera, and working simulator navigation. Snap documents local CLI export for Lens packages. Whether that output can be used as the simulator’s environment remains unverified. Try one wall in a separate test project before committing to this route. [Lens Studio CLI export reference](https://developers.specs.com/docs/publishing/publish-from-ci#export-from-lens-studio-in-ci)

The first milestone is the in-editor boundary test with the real guide running. A working screenshot of the floor texture already proves local source loading. The custom wall and artwork still need to pass together before migrating the gallery.
