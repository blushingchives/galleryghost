# GalleryGhost

## Run the museum in Lens Studio Preview

The project was saved with **Lens Studio 5.25.1**. Use the desktop editor with its SPECS Preview and the Lens Studio MCP connection available to your coding agent. The judging demo runs locally. You can leave the optional Node.js backend stopped and both provider keys empty.

1. Download or clone the complete project, extract it to a writable directory, and open **musguide.esproj** in Lens Studio. Keep the Assets and Packages folders alongside the project file. Wait for asset import and script compilation to finish.
2. Open the main **Preview** panel and choose **SPECS 27**. Use **Interactive** input. The museum is a project-local environment. If a grid or a furnished living room appears, the editor is using one of its stock environments.
3. With the project open, give the following prompt to the coding agent connected to Lens Studio. This assigns the custom input using the path on your machine. The toolbar can continue showing a stock environment name.

   > Load this project's Assets/MuseumSource/NativeMuseum folder as the main Lens Studio Preview panel's Interactive input. Use the source-assignment snippet in Assets/MuseumSource/Native-Interactive-Preview-Plan.md through ExecuteEditorCode, passing the absolute path of NativeMuseum as args.folder. Keep SPECS 27 selected. Read back the input path and confirm that Preview shows the museum.

4. Start or resume Preview and enable its audio. You should see a framed painting with the title and QR code together beneath it. The museum walls should extend beyond the guide’s display area. **Simulate Device Display** previews the optical appearance of the glasses. Switching it off helps inspect the authored colors.
5. Focus the Preview panel. Use the Interactive camera controls (WASD to walk and right-drag to look around). Look down toward your feet. Turn on **Narration** and **Q&A** by pointing at each switch and left-clicking. A click in Preview stands in for a pinch on SPECS. Look up again. The switches are available whenever you look down.

### Try the first stop

Face the QR beside **The Scream** from inside five metres and hold it in view for one second. Listen for the engagement sound. When the guide arrives, select the question about the figure and look for the cue around its head and hands. If the guide moves silently, check the Narration switch and Preview audio. If there are no questions beside the guide, check the separate Q&A switch.

Walk to **Wheat Field with Cypresses** and aim at its plaque to switch. Then go through the open doorway, face **David’s** plaque and select a question. Circle the sculpture while the answer plays. To replay an introduction, leave its floor boundary, return and acquire the plaque again.

If the custom room disappears after changing Preview sources, repeat step 3. If a plaque doesn’t activate, approach from the printed side and bring the QR toward the center of the view. Speaking into the computer microphone will not activate the preset questions.

### Project references

- [Tour design record](Assets/MuseumSource/Museum-Design-Record.md) for interaction rules and device assumptions.
- [Native Preview setup](Assets/MuseumSource/Native-Interactive-Preview-Plan.md) for the editor input assignment.
- [Printable QR plaques](Assets/MuseumSource/Markers/Museum-QR-Plaques.html) for hardware trials. Print at 100% and check that the patterned square measures 10 cm across.
- [Optional voice backend](server/README.md) for the Node.js service, credentials and local tests.
- [Asset credits and licenses](Assets/MuseumSource/ASSET-CREDITS.md) for the artwork images, adapted sculpture, guide model and audio.

## Problem Statement

A museum audio guide can tell you to look at the hands in a painting. If you miss the detail it means, replaying the sentence leaves you with the same question. A human guide can see your hesitation, point to the spot, and let you ask, “Do you mean here?” That exchange is what I wanted to bring to a self-guided visit.

Even starting a tour can take work. With a loaned audio device, you may have to find the exhibit number and figure out which buttons to press. A phone-based AR tour can ask you to find the right QR code, raise the camera, and hold it steady. For someone with a hand tremor, including some older visitors, that can make a simple stop frustrating. And when an experience keeps asking you to look through a phone, the AR can start to feel like a gimmick. I wanted to keep the visitor’s attention on the artwork.

## Proposed Solution

GalleryGhost is a guide for SPECS that a museum could lend out at the entrance. Each exhibit has a QR code next to its name. With the plaque placed in the visitor’s natural line of sight, looking toward the artwork brings the code into view and calls the guide over. There’s no phone to steady or scan button to press.

Stand in front of Edvard Munch’s *The Scream* and ask whether the figure is screaming. The guide points, a highlight appears around the head and hands, and you can see the gesture it’s describing as you listen. At Van Gogh’s *Wheat Field with Cypresses*, the guide can draw your eye to the trees or the wheat. Walk through the doorway to Michelangelo’s *David* and you can circle the cast while the guide describes its stance.

The avatar gives you someone to turn to at each stop. Looking down reveals two independent switches. Turn on **Narration** for an automatic introduction, or leave it off and use **Q&A** when something catches your eye. The guide still moves between exhibits when both switches are off.

## Technical Implementation

I used the **Devpost Learn skill pack** for the initial design and built GalleryGhost in **Lens Studio** with **Codex and the CLAD plugin**, connected through the **Lens Studio MCP**. Walking through the custom museum in **SPECS Interactive Preview** shaped much of the final design.

**Finding and keeping a stop.** The device implementation decodes QR codes from camera frames and uses the known width of the printed code to estimate its position. Preview simulates that first sighting using the visible face of each plaque. An eligible code must stay selected for one second. If you’re two metres from one painting but looking directly at another three metres away, the second painting takes priority. Distance breaks close ties in viewing direction. Holding the new selection for a second switches the guide and interrupts the previous story.

Once the Lens recognizes a plaque, it remembers the position for that visit. A floor arc shows the five-metre horizontal boundary. You can walk behind *David* and keep listening even after the code goes out of view. Spending a quarter of a second outside the boundary ends the stop. Scanning the plaque again starts the story from the beginning. Five metres is the boundary used by the software. Reading the printed code at that distance also depends on lighting, angle, and camera resolution.

**Spoken questions.** The intended experience lets you ask a question aloud while looking at a work. In the live prototype, Snap ASR supplies a transcript to the Lens. A local TypeScript filter checks whether the words sound like a question about the current exhibit. The Node.js backend receives accepted question text and exhibit context, asks Claude for an answer grounded in the supplied facts, and synthesizes the reply for playback. If you move on before the reply arrives, the Lens discards it. The desktop demo uses the preset flow described under [Limitations](#limitations).

## Challenges Faced

The first time I walked through the gallery in Preview, the walls stopped at the edge of the glasses display. My coding agent initially told me the museum could only be drawn as an AR projection. What made me question that answer was Lens Studio’s own *Sunlit Room*. Its furniture filled the whole view, while the Lens drew inside the glasses display. That was exactly the behavior I wanted.

After more prompting and checking online resources, I got a project-local Interactive Preview environment working. The room, artwork, and printed plaques now belong to the simulated surroundings. The Lens supplies the guide and annotations. I could finally walk around *David* and check whether the statue hid the guide when I stepped behind it.

Speech recognition took a similar round of investigation. My agent was confident the ASR integration would work. When speaking into the desktop microphone produced no question, I had to pin down where the module actually ran. The voice design called for testing on glasses, while the judges needed a tour they could try in Preview.

## Limitations

Snap’s automatic speech recognition module requires physical glasses. For the hackathon, each exhibit has two preset questions visitors can select beside the guide. The six answers and their visual cues are authored in advance. Together with the nine narration clips, they play locally without a backend or API key. The complete live voice flow still needs an end-to-end test on SPECS. [Snap ASR documentation](https://developers.snap.com/spectacles/about-spectacles-features/apis/asr-module)

```text
Live voice prototype
Speak → Snap ASR → question filter in the Lens
      → Node.js + Claude → server-generated speech → playback

Hackathon demo
Select a question → play its bundled WAV and highlight the detail
```

Voice quality mattered to me because you spend the whole visit with the same guide. A rushed answer can finish before you’ve found the detail it describes. I wanted a voice visitors could feel comfortable listening to, with enough time to follow a pointing gesture. I generated the demo WAVs ahead of time with OpenAI’s text-to-speech model using the Ballad voice, so I could listen to each line alongside the artwork.

## What's next for GalleryGhost

- **Cover larger exhibits.** A single plaque works for a small painting. A mural or a sculpture with several approaches may need multiple codes tied to the same work, or a boundary that follows its footprint. Walking between markers should feel like one continuous visit.
- **Make live answers faster and better grounded.** The prototype gives Claude a short set of facts for each exhibit. I’d add retrieval-augmented generation (RAG) over curator-approved material, then measure the time from the end of a question to the first audible word. A well-sourced answer still feels awkward if the visitor has already moved on.
- **Point to details visitors ask about.** Today the guide can point to hand-authored regions on paintings and volumes around parts of the statue. I’d like it to locate a detail from a visitor’s own question and place a visual cue there when it can identify the detail reliably.
- **Make the avatar feel more like a guide.** I’d work on how it approaches a piece, turns toward a detail, and times its gesture with the spoken phrase. Those small movements matter when someone is trying to follow along.
