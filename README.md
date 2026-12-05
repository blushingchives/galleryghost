# AR Museum Guide

A museum guide for SPECS that stands beside the art and points out the detail you came to see.

## Run the museum in Lens Studio Preview

The project was saved with **Lens Studio 5.25.1**. Use the desktop editor with its SPECS Preview and the Lens Studio MCP connection available to your coding agent. The judging demo runs locally. You can leave the optional Node.js backend stopped and both provider keys empty.

1. Download or clone the complete project, extract it to a writable directory, and open **musguide.esproj** in Lens Studio. Keep the Assets and Packages folders alongside the project file. Wait for asset import and script compilation to finish.
2. Open the main **Preview** panel and choose **SPECS 27**. Use **Interactive** input. The museum is a project-local environment. If a grid or a furnished living room appears, the editor is using one of its stock environments.
3. With the project open, give the following prompt to the coding agent connected to Lens Studio. This assigns the custom input using the path on your machine. The toolbar can continue showing a stock environment name.

   > Load this project's Assets/MuseumSource/NativeMuseum folder as the main Lens Studio Preview panel's Interactive input. Use the source-assignment snippet in Assets/MuseumSource/Native-Interactive-Preview-Plan.md through ExecuteEditorCode, passing the absolute path of NativeMuseum as args.folder. Keep SPECS 27 selected. Read back the input path and confirm that Preview shows the museum.

4. Start or resume Preview and enable its audio. You should see a framed print with the title and QR code together beneath it. The museum walls should extend beyond the guide’s display area. **Simulate Device Display** previews the optical appearance of the glasses. Switching it off helps inspect the authored colors.
5. Focus the Preview panel. Use the Interactive camera controls (WASD to walk and right-drag to look around). Look down toward your feet. Turn on **Narration** and **Q&A** by pointing at each switch and left-clicking. A click in Preview stands in for a pinch on SPECS. Look up again. The switches are available whenever you look down.

### Try the first stop

Face the QR beside **The Great Wave** from inside five metres and hold it in view for one second. Listen for the engagement sound. When the guide arrives, select the question about Mount Fuji and look for the cue on the mountain. If the guide moves silently, check the Narration switch and Preview audio. If there are no questions beside the guide, check the separate Q&A switch.

Walk to **Wheat Field with Cypresses** and aim at its plaque to switch. Then go through the open doorway, face **David’s** plaque and select a question. Circle the sculpture while the answer plays. To replay an introduction, leave its floor boundary, return and acquire the plaque again.

If the custom room disappears after changing Preview sources, repeat step 3. If a plaque doesn’t activate, approach from the printed side and bring the QR toward the center of the view. Speaking into the computer microphone will not activate the preset questions.

### Project references

- [Tour design record](Assets/MuseumSource/Museum-Design-Record.md) for interaction rules and device assumptions.
- [Native Preview setup](Assets/MuseumSource/Native-Interactive-Preview-Plan.md) for the editor input assignment.
- [Printable QR plaques](Assets/MuseumSource/Markers/Museum-QR-Plaques.html) for hardware trials. Print at 100% and check that the patterned square measures 10 cm across.
- [Optional voice backend](server/README.md) for the Node.js service, credentials and local tests.
- [Asset credits and licenses](Assets/MuseumSource/ASSET-CREDITS.md) for the artwork images, adapted sculpture, guide model and audio.

## Why a museum guide belongs on glasses

Look at Hokusai’s *The Great Wave*. The wave is easy to find. Mount Fuji is easy to miss. An audio guide can tell you the mountain is there, but you still have to work out which of those little white peaks it means. In this tour, ask about Fuji and the guide marks the mountain on the print while you listen.

I designed this for the visitor who would borrow a pair of glasses at the museum entrance the way they might borrow an audio guide. There are three stops and no prescribed order. You can spend the whole visit listening, ask just one question, or walk around in silence.

## A visit in three stops

At *The Great Wave*, you can pick out Fuji or follow one of the long boats under the wave. At Van Gogh’s *Wheat Field with Cypresses*, the guide can draw your eye to the trees or the wheat. Walk through the doorway to Michelangelo’s *David* and the same idea takes a different shape. A flat outline works on a print. A three-dimensional cue around the sling or the legs gives you a detail to follow as you walk around the sculpture.

Looking down brings up two independent switches. **Narration** plays the exhibit introduction. **Q&A** puts two questions beside the guide. Turning off narration leaves the questions available. With both switches off, the guide still finds your exhibit and moves into place. That makes it possible to change your mind halfway through a visit without going back to a menu.

## How the guide knows where you are

Each exhibit has a QR code beside its name. Hold the plaque in view for about a second and the Lens selects it. In a small gallery, the nearest painting can easily be the wrong one. If two eligible plaques are visible, the Lens favors the one closest to the center of your view and uses distance to settle close calls. You can look past a painting two metres away to select one three metres away.

Once the guide has found a plaque, it remembers its position for the visit. You can turn from the label to the painting or walk behind David and keep listening. An AR arc on the floor shows the five-metre horizontal boundary. Step outside it for a quarter of a second and the stop ends. Return and scan again to hear the introduction from the beginning. Looking at another eligible plaque for a second switches stops even where the two areas overlap.

On SPECS, the Lens uses camera frames, a QR decoder and the known size of the printed code to estimate its position. Five metres is the tour boundary. Actual reading distance depends on how many clear pixels the camera can see, the angle of the plaque and the light. Desktop Preview models recognition from the position and visible face of each simulated plaque. Preview can exercise the selection rules, while printed-code range still needs a test in a real gallery.

## Building a room the visitor can actually walk through

The first build exposed a mistake immediately. The gallery walls ended at the edge of the glasses display. I had built the museum into the Lens, so it appeared to be something the visitor was wearing.

I used the SPECS Experience Builder with Lens Studio and built a custom Interactive Preview environment. The walls, bench, artworks, spotlights and plaques belong to that environment. The Lens adds the guide, controls, boundary and exhibit highlights. The two works on paper and canvas retain their original dimensions. David is a 2.3-metre study cast. In a museum the real room and collection would supply that first layer.

The split also raised a practical question. From the far side of David, should you see the guide through the marble? A depth mesh of the gallery hides the guide behind the statue and walls in Preview. The device path uses a world mesh for occlusion. The look-down switches draw over nearby furniture so a bench can’t hide the controls. In Preview the guide takes one to two seconds to walk between stops when movement is needed.

## What happens when you ask a question

The original design let visitors speak naturally. Snap’s speech recognition module (ASR) runs on SPECS, and desktop Lens Studio Preview cannot exercise that microphone flow. Since Preview is where the hackathon experience is judged, I kept the voice implementation in the project and built a second way to ask a question. Both lead back to the exhibit you are looking at. [Snap ASR documentation](https://developers.snap.com/spectacles/about-spectacles-features/apis/asr-module)

```text
Hackathon demo · Lens Studio Preview
Pinch a question beside the guide
  → Play its recorded answer and highlight the detail

Live voice prototype · requires SPECS and a server
Speak → Snap ASR returns a transcript to the Lens
  → A local filter selects likely questions
  → Node.js sends the question and exhibit context to Claude
  → The server synthesizes speech and the Lens plays the reply
```

The demo includes nine narration clips and six answers, generated ahead of time with OpenAI’s text-to-speech model and the Ballad voice. They ship as WAV files. A judge can hear the same performance and see the same pointing cue without a microphone, server or API key.

The live prototype addresses a different problem. Someone in a gallery might be speaking to a friend. A TypeScript filter checks the final transcript for question wording and exhibit context before sending text to our backend. The backend does not receive the visitor’s microphone recording. The filter can miss an indirect question or accept a remark meant for someone else. If the visitor moves on while a reply is being prepared, the Lens discards the late reply so the previous exhibit cannot interrupt the next one.

## What I’d test in a museum

The most useful change came from walking around David in Preview. Making visitors keep a QR code in view made sense to the detector and very little sense to someone looking at a sculpture. Remembering the plaque lets the visitor give their attention back to the work.

The remaining tests need a venue and glasses. I’d start with two plaques in the same sightline, a glossy label under a spotlight, and a visitor circling David while another person asks a question nearby. Those cases would tell me where to mount the codes, how well the guide stays hidden behind the sculpture, and whether the speech filter can distinguish a visitor’s question in a busy room. The complete live voice path still needs an end-to-end hardware test.
