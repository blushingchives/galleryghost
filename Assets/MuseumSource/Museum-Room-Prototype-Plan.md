# Museum room prototype

**For review before scene edits.** This is the next milestone in the [AR Museum Guide plan](../../AR-Museum-Guide-Plan.md).

A visitor borrows Specs at the museum entrance and walks up to a work hanging on the wall. The museum supplies the room, bench, and artworks. Specs supplies the guide, narration, and a cue that can point out a detail. The first prototype recreates that visit in Lens Studio Preview so we can review the room and the sightlines before testing at a venue.

## What the visitor sees

Use the roughly 8 × 6 m exhibition room from the [gallery model already in the project](../MuseumMedia/gallery.glb). Start the visitor just inside the doorway, facing Hokusai. Hang Van Gogh on the adjacent wall so that turning the corner reveals the second work. Place **one bench** near the middle, slightly off the entrance sightline. Leave a clear path around it to both works and a place for the guide to stand beside each frame.

| Exhibit | Proposed mounting |
| --- | --- |
| Hokusai, *The Great Wave* | A woodblock print on paper, with a pale mat and a shallow recessed frame. Start at the original sheet width of 38.1 cm. The visitor can step closer to find Fuji. [Met record](https://www.metmuseum.org/art/collection/search/39799) |
| Van Gogh, *Wheat Field with Cypresses* | An oil on canvas, with a deeper frame and a visible side edge. Start at the original canvas width of 93.4 cm. [Met record](https://www.metmuseum.org/art/collection/search/436535) |

These are starting dimensions for Preview. Preserve the full image and its proportions within each mount. For a physical test, use the measured dimensions of the actual picture or reproduction.

## Build order

1. **Stage the room.** Isolate the first room’s 12 floor tiles, four wall runs, and bench `086-gallery-bench`. The source shell has two door openings and no ceiling. Use one opening for the entrance, finish the sightline through the other, and add a simple ceiling so looking up or through a doorway still reads as indoors. Use a neutral Preview environment and review the entrance view before adding the guide.
2. **Mount the two works.** The source frames `062-framed-canvas-large` and `063-framed-canvas` start on the same wall. Fit the smaller surround to Hokusai and move the larger one to the adjoining wall for Van Gogh. Remove their abstract inserts and use the bundled Met images as the faces. Each frame, image, and label shares a wall-relative placement. Keep the existing exhibit ID, invisible hit area, and detail coordinates aligned with the visible image edges. Check Hokusai from the front and the side before placing Van Gogh.
3. **Keep the museum scenery exclusive to Preview.** Separate the simulated walls, floor, bench, frames, and artwork faces from the Lens layers that carry the guide and cues. The device configuration must start with the simulated scenery hidden. Today the artwork script creates the image, frame backing, hit area, and highlight together. Split that responsibility so hiding a digital picture leaves its target and cue usable. [Current artwork script](../Scripts/MuseumArtworkView.ts)
4. **Fit the existing guide to the room.** Place a stopping point beside each work and route the guide around the bench. The current route uses fixed world coordinates. Move those points into the room layout so a frame can be repositioned without rewriting the walk. Keep the current dwell, manual selection, and local narration controls. [Current guide route](../Scripts/MuseumGuideMotion.ts)

## Review the prototype

- **From the doorway**, the visitor sees one coherent gallery, two exhibits, and one bench. Save an entrance view and an oblique view for review.
- **From beside each work**, the frame has visible depth, stays against the wall, and keeps the image inside the opening. The visitor can approach either piece without passing through the bench.
- **During the tour**, select Hokusai, interrupt its second sentence with the recorded Fuji question, sidestep, and confirm the ring stays on the mountain. Continue should restart that sentence. Move to Van Gogh and confirm the guide clears the bench and the next cue lands on the cypresses. The previous build passed startup checks. These interactions still need an end-to-end Preview test.
- **With the simulation scenery hidden**, confirm that both digital artwork faces, both frames, the room, and the bench disappear while the existing guide and cues still work at the configured exhibit positions. Matching those positions to a particular museum’s walls is a later on-site test.

The milestone ends with the room walkthrough and the two exhibit checks. Automatic artwork recognition, changes to guide controls, and live n8n Q&A are later decisions.
