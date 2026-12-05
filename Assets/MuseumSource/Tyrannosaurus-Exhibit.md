# Tyrannosaurus rex exhibit

The prototype keeps both artworks at their original display widths. A connected hall houses a 12 m long T. rex skeleton and uses the existing guide, captions, recorded question, and sentence resume flow.

## Model and preparation

Source model by the Smithsonian Digitization Program Office, redistributed with a CC0 1.0 license at https://zenodo.org/records/21530057. The source display contains a standing T. rex above a separate Triceratops. The prepared exhibit removes the Triceratops primitive, decodes Draco compression, rotates the skeleton into a length-along-X pose, places the feet at Y = 0, and applies a uniform scale to reach 12 m in length. The resulting skeleton is approximately 4.27 m tall and 3.18 m wide. It retains the source fossil texture. It is a static exhibit.

Prepared file `Assets/MuseumMedia/TyrannosaurusSkeleton.glb`. Geometry report `Assets/MuseumSource/Tyrannosaurus-geometry.json` records measured bounds and primitive counts. Preparation scripts live in `Assets/MuseumSource/DinosaurTools/`.

## Exhibit facts and narration

The Natural History Museum describes T. rex as a carnivorous, two-legged dinosaur from 68–66 million years ago, typically around 12 m long. National Museums Scotland describes its long tail as helping balance its body. The exhibit uses those facts and does not identify this model as a different museum’s specimen.

Sources checked on 4 December 2026

- https://www.nhm.ac.uk/discover/dino-directory/tyrannosaurus.html
- https://www.nms.ac.uk/discover-catalogue/tyrannosaurus-rex

Three local introduction sentences

1. This is Tyrannosaurus rex, one of the largest meat-eating dinosaurs.
2. An adult could reach about twelve metres from its head to the tip of its tail.
3. Look at the huge skull, the deep rib cage, and the long tail that helped balance its body.

Recorded question — Why is its tail so long?

Recorded answer — Its long, powerful tail helped balance its large head and body as it moved on two legs.

Pointing targets are the skull, rib cage, and tail. The recorded answer points at the tail. Local WAVs are synthesized with the same Windows desktop voice as the existing tour, at 24 kHz mono, 16-bit PCM. The four filenames start with `tyrannosaurus-` under `Assets/MuseumSource/museum-voice/media/`.
