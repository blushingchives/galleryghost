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

I’ve always enjoyed visiting museums and learning about the history of a place, the events that shaped it, or the animals that once lived there. One frustration, though, is how often the tools meant to help visitors understand an exhibit end up drawing their attention away from it.

Using an audio guide often starts with a hunt for a QR code to scan or a number to key in. Even after finding the right track, a visitor might hear a whole explanation of a figure in a painting and still wonder which figure the narrator meant. A museum guide could simply point to it.

Some AR-enabled exhibits ask museum-goers to download an app and hold up their phones to see the content. When visitors are standing in front of a painting, it feels a little strange to ask them to look at it through a phone. With their attention on a small screen, it’s easy to miss the scale of the artwork and appreciate how the curator has arranged the space around it. Holding a phone steady can also be difficult for visitors with limited strength or dexterity, including some older adults.

What’s missing from both experiences is the back-and-forth conversation between the visitor and museum guide. A visitor can ask, “Why is that figure facing the other way?” The guide can point to a detail in the painting, explain why it matters, and answer whatever the visitor asks next. That kind of exchange inspired GalleryGhost.

## Proposed Solution

GalleryGhost brings the narration of an audio guide and the visual cues of AR together in a personal museum guide on Snap’s Specs AR glasses. When a visitor approaches a supported exhibit, such as a painting or sculpture, the glasses recognise it automatically. A virtual guide appears beside the exhibit and starts telling its story.

Visitors can ask questions as they look around. If someone asks, “Why is that figure facing the other way?”, the guide can point to the figure and highlight a detail in the painting as it explains the answer. When the visitor moves on, the guide walks with them and takes its place beside the next exhibit, ready for the next question.

The idea is to bring back what feels personal about walking through a museum with a guide. Visitors can pause when something catches their eye, ask about it in their own words, and keep looking at the exhibit while the guide answers.

## Technical Implementation

GalleryGhost was built in **Lens Studio** with **Codex**, using the **CLAD plugin** and **Lens Studio MCP**. The **Devpost Learn skill pack** helped shape the initial design. A custom museum in **SPECS Interactive Preview** made it possible to walk through the tour during development and check practical details, such as whether the guide blocked a visitor’s view or pointed clearly enough to follow.

### How the guide finds an exhibit

Each exhibit has a QR code beside its title. On physical SPECS, the Lens is designed to read the code from the camera feed and use its known printed width to estimate where the plaque is in the room. Desktop Preview simulates detection using the position and orientation of each plaque. When several plaques are visible, the Lens favours the one closest to the centre of the visitor’s view and uses distance to break close ties.

Looking at a plaque for one second calls the guide to that exhibit. The avatar follows a route laid out in advance, with waypoints around the bench and through the doorway. If narration is on, the guide begins the introduction when it arrives.

Once the guide starts speaking, visitors can look away from the plaque and walk around the exhibit without interrupting the guide. Looking at another plaque for one second interrupts the narration and calls the guide to the new exhibit. If a visitor stays more than five metres from the current plaque for a quarter of a second, the guide stops narrating. Looking at the same plaque again from within range restarts the introduction.

### How the guide answers questions

**Intended experience on SPECS.** Visitors ask questions aloud while looking at an exhibit. The Lens uses Snap’s automatic speech recognition (ASR) module to turn speech into text. A rule-based filter in the Lens checks the final transcript for likely questions and requests. For example, it accepts “Show me the trees” and recognises “Why?” as a follow-up to an earlier answer. It also filters out common remarks such as “Are you ready?” before making a backend request.

The Lens first checks whether it already has a recorded answer for the current exhibit. Each exhibit has two prerecorded answers, and a few keyword rules let the guide recognise variations of the first question. When it finds a match, the Lens plays the bundled recording and points to the associated detail. For other non-recorded questions, the Lens sends the question **as text** to a **Node.js backend**, along with the exhibit ID and any previous exchange for that exhibit.

The intended backend uses retrieval-augmented generation (RAG) to find relevant material from curator-approved sources and use it to answer the visitor’s question. The prototype currently looks up a fixed set of facts and visual details by exhibit ID and supplies them to the language model. The backend returns a short answer and, where relevant, a predefined detail for the guide to point to. The Lens then requests a spoken version through the backend’s text-to-speech service. If the visitor has moved to another exhibit by the time the reply arrives, the Lens discards it.

**Compromise for the hackathon demo.** Snap’s ASR module requires physical glasses and is unavailable in Lens Studio Preview. Speaking into the computer’s microphone therefore cannot produce the transcript that starts the live Q&A flow. To make the interaction usable in Preview, two selectable questions appear beside the guide at each exhibit when Q&A is enabled.

Selecting a question plays its bundled answer and shows the corresponding visual cue. At _The Scream_, for example, visitors can select the question about the figure and see the guide point to its head and hands as the answer plays. All six question-and-answer interactions run locally without a backend or API key. The demo lets visitors experience the timing of the voice, gesture, and highlight, while open-ended spoken Q&A still needs an end-to-end test on physical SPECS.

## Limitations

Snap’s automatic speech recognition (ASR) is only available on physical SPECS, so Lens Studio Preview can’t transcribe visitors’ questions live. For the hackathon demo, visitors can choose from two preset questions at each exhibit. Since the questions are fixed, I prerecorded the answers and bundled them with the Lens so the demo can run without a separate backend. The [intended live Q&A flow](#how-the-guide-answers-questions) still needs end-to-end testing on the glasses.

Currently, all narration and Q&A audio in the demo is generated using OpenAI’s Ballad text-to-speech voice. To my ear, it sounds more natural than most text-to-speech voices, but it can still sound robotic at times. The goal of GalleryGhost is to make visitors feel like they have a personal museum guide beside them, it is importent to make the voice to sound as human as possible.

## Challenges Faced

Codex initially put the whole museum inside the Lens. When I opened the _Plane_ scene in Preview, I could see the gallery inside the glasses’ AR display, but the rest of the room was still an empty plane. Codex told me this couldn’t be changed. Looking at Lens Studio’s _Sunlit Room_ myself helped me figure out what to ask for: load the gallery as the Preview environment and use the Lens for the guide and its annotations.

I also expected to be able to ask the guide a question through my computer’s microphone. It was only after I tried it that I realised Snap’s speech recognition module needs physical glasses. For the demo, I added two questions at each exhibit so visitors could still choose one, hear the answer, and follow the guide’s gesture.

## What I Learnt

I learnt my way around Lens Studio by building the tour. Getting the guide to walk up to a painting and start speaking when it arrived taught me how to connect scripts, animation, and audio in a scene.

Working with Codex through CLAD and the Lens Studio MCP also changed how I give a coding agent feedback. In the case of the museum environment, pointing Codex to _Sunlit Room_ and explaining what I saw there was more helpful than asking it to fix the same issue again.

I also learnt what to consider when designing for AR. The glasses have a limited field of view, and visitors can approach an exhibit from different angles. That affected where I placed the guide and how it pointed, so visitors could follow a gesture while keeping the artwork in view.

## What's next for GalleryGhost

**Support larger exhibits.** The tour currently uses one QR plaque per exhibit. That works for a small painting, but someone walking along a mural could leave the plaque’s range while they’re still looking at the same piece. I’d like to let museums place several plaques around a single work so visitors can move between them without restarting the narration.

**Improve live answers.** The prototype currently has a short set of facts for each exhibit. I’d like to use retrieval-augmented generation (RAG) so the backend can look up passages from curator-approved material that relate to a visitor’s question and use them to answer it. I’d also like to test the full exchange on the glasses, measure how long visitors wait to hear a reply, and see where I can shorten that wait.

**Point to details that visitors ask about.** The pointing targets and annotations are currently hardcoded for each exhibit. For open-ended Q&A, the backend would need to work out which detail a visitor means from their question and locate it on the exhibit. If someone asks, “What’s that building in the background?”, the backend would need to find the building in the painting and tell the Lens where the guide should point and where to draw the highlight.

**Make the guide’s movements feel more natural.** I’d like to refine how the guide walks up to an exhibit, turns towards it, and points as it speaks. In particular, I want the guide to point just before it mentions a detail, giving visitors a moment to find it before the explanation continues.
