# GalleryGhost

![GalleryGhost — Your personal AR museum guide. A small ghost peeks from the corner of a picture frame.](devpost/galleryghost-banner.png)

## Run the GalleryGhost in Lens Studio Preview

The project was saved with **Lens Studio 5.25.1**. The judging demo runs locally without a backend or provider keys.

Clone the project in PowerShell:

```powershell
git clone -c core.longpaths=true https://github.com/blushingchives/galleryghost.git
cd galleryghost
git status --short
```

The last command should print no changed files. `core.longpaths=true` supports the museum's long asset paths on Windows. Assets are stored directly in Git; Git LFS is not required. Alternatively, use GitHub's **Code > Download ZIP** and extract the complete archive.

If an earlier clone reported an active `post-checkout` hook or files that “should have been pointers,” clone the corrected repository into a new directory after the fix is published:

```powershell
git clone -c core.longpaths=true https://github.com/blushingchives/galleryghost.git galleryghost-clean
```

Keep any work in the old directory until the new copy opens successfully. Do not disable Git's clone protection.

1. Download or clone the complete project, extract it to a writable directory, and open **galleryghost.esproj** in Lens Studio. Keep the Assets and Packages folders alongside the project file. Wait for asset import and script compilation to finish.
2. Open the main **Preview** panel and choose **SPECS 27**. Use **Interactive** input. The museum is a project-local environment. If a grid or a furnished living room appears, the editor is using one of its stock environments.
3. In the Preview panel, open the environment picker (it may show **Sunlit Room**). Choose **Import Scene from Lens Folder**, browse to `Assets/MuseumSource/NativeMuseum`, and select the **NativeMuseum** folder itself. It contains `scene.scn`. If the picker stays on the stock room after import, select the imported museum from the list.

   **Backup if the import option is missing or the stock room persists.** With the project and Preview panel open, give your Lens Studio coding agent this prompt:

   > Load `Assets/MuseumSource/NativeMuseum` as the Interactive Preview environment for GalleryGhost. Check that the museum appears behind the AR guide.

4. Start or resume Preview and enable its audio. You should see a framed painting with the title and QR code together beneath it. The museum walls should extend beyond the guide’s display area. **Simulate Device Display** previews the optical appearance of the glasses. Switching it off helps inspect the authored colors.
5. Focus the Preview panel. Use the Interactive camera controls (WASD to walk and right-drag to look around). Look down toward your feet. Turn on **Narration** and **Q&A** by pointing at each switch and left-clicking. A click in Preview stands in for a pinch on SPECS. Look up again. The switches are available whenever you look down.

### Project references

- [Tour design record](Assets/MuseumSource/Museum-Design-Record.md) for interaction rules and device assumptions.
- [Native Preview setup](Assets/MuseumSource/Native-Interactive-Preview-Plan.md) for the editor input assignment.
- [Printable QR plaques](Assets/MuseumSource/Markers/Museum-QR-Plaques.html) for hardware trials. Print at 100% and check that the patterned square measures 10 cm across.
- [Optional voice backend](server/README.md) for the Node.js service, credentials and local tests.
- [Asset credits and licenses](Assets/MuseumSource/ASSET-CREDITS.md) for the artwork images, adapted sculpture, guide model and audio.

## Problem Statement

I’ve always enjoyed visiting museums and learning about the history of a place, the events that shaped it, or the animals that once lived there. One frustration, though, is how often the tools meant to help visitors understand an exhibit end up drawing their attention away from it.

Using an audio guide can start with a hunt for [a QR code to scan or a number to key in](https://www.sfmoma.org/read/tune-in-at-sfmoma/). Even after finding the right track, a visitor might hear a whole explanation of a figure in a painting and still wonder which figure the narrator meant. A human guide standing beside the visitor could simply point to the figure.

Some exhibitions use phone apps to add an AR layer to the artwork. With [Hockney AR](https://reflexarc.co.uk/projects/david-hockney-ar), visitors could point their phone at a painting and watch it take shape on screen, stroke by stroke. While I can see the appeal of these kinds of AR systems, when visitors are standing in front of a painting, it feels a little strange to ask them to look at it through a phone. With their attention on a small screen, visitors may miss the true scale of the artwork and the chance to appreciate how the curator has arranged the space around it. Holding a phone steady can also be difficult for visitors with limited strength or dexterity, including some older adults.

What’s missing from both experiences is the back-and-forth conversation between the visitor and a human guide. A visitor can ask, “Why is that figure facing the other way?” The guide can point to a detail in the painting, explain why it matters, and answer whatever the visitor asks next. That kind of exchange inspired GalleryGhost.

## Proposed Solution

GalleryGhost brings the narration of an audio guide and the visual cues of AR together in a personal virtual museum guide on Snap’s Specs AR glasses. When a visitor looks towards a supported exhibit, such as a painting or sculpture, the glasses recognise the exhibit and a virtual guide appears beside the artwork to tell its story.

![GalleryGhost standing beside The Scream and David](https://specs-hackathon-r2.wenkang.dev/galleryghost-standing-pair.png)

Visitors can ask questions as they look around. If someone asks, “Why is that figure facing the other way?”, the virtual guide can point to the figure and highlight a detail in the painting as it explains the answer. When the visitor moves on, the guide walks with them and takes its place beside the next exhibit, ready for the next question.

![GalleryGhost pointing out details in The Scream and Wheat Field with Cypresses](https://specs-hackathon-r2.wenkang.dev/galleryghost-pointing-pair.png)

The idea is to bring back what feels personal about walking through a museum with a human guide. Visitors can pause when something catches their eye, ask GalleryGhost about it in their own words, and keep looking at the exhibit as they listen.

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

![Intended live Q&A flow on SPECS, from a visitor’s spoken question to the virtual guide’s response](https://specs-hackathon-r2.wenkang.dev/SPECS-ideal-qna.png)

**Compromise for the hackathon demo.** Snap’s ASR module requires physical glasses and is unavailable in Lens Studio Preview. Speaking into the computer’s microphone therefore cannot produce the transcript that starts the live Q&A flow. To make the interaction usable in Preview, two selectable questions appear beside the guide at each exhibit when Q&A is enabled.

Selecting a question plays its bundled answer and shows the corresponding visual cue. At _The Scream_, for example, visitors can select the question about the figure and see the guide point to its head and hands as the answer plays. All six question-and-answer interactions run locally without a backend or API key. The demo lets visitors experience the timing of the voice, gesture, and highlight, while open-ended spoken Q&A still needs an end-to-end test on physical SPECS.

## Limitations

Snap’s automatic speech recognition (ASR) module only runs on physical SPECS. As a compromise, the Lens Studio Preview demo lets visitors choose from two preset questions per exhibit. The live Q&A flow still needs to be tested on the real glasses.

All narration and Q&A recordings use OpenAI’s Ballad text-to-speech voice. Some lines still sound robotic, especially during Q&A. A natural, human-sounding voice matters because asking GalleryGhost a question should feel like talking to a museum guide.

## Challenges Faced

Early on, Codex built the whole museum inside the Lens. When I opened the _Plane_ scene, the gallery appeared inside the glasses’ AR display, but I could still see the empty plane around it. I wanted the gallery to fill the room, with the Lens adding the virtual guide and its annotations.

Codex initially told me this couldn’t be changed. What made me question that was Lens Studio’s _Sunlit Room_, where the furniture was visible across the whole Preview window. Once I showed Codex the behaviour I was trying to reproduce, I was able to get the museum working as a custom Preview environment.

## What I Learnt

Building GalleryGhost taught me how scripts, animation, and audio fit together in Lens Studio. The tricky part was getting the timing right. If the narration started while the virtual guide was still walking, it would begin introducing the painting before it was in place. I had to make the narration wait until the guide reached the exhibit.

I also got more comfortable using Codex with CLAD and the Lens Studio MCP. When something looked wrong in Preview, I learnt to point out exactly what I could see, describe what I expected, and give Codex a small change to try. That made it easier to judge for myself whether a fix actually worked.

One thing I learnt about designing for AR was how much placement depends on where the visitor stands. The glasses have a limited field of view, so placing the avatar beside a painting is only part of the job. Its gesture also needs to be clear from different angles, and visitors need to be able to see the detail it’s pointing to.

## What's next for GalleryGhost

**Support larger exhibits.** The tour currently uses one QR plaque per exhibit. That works for a small painting, but someone walking along a mural could leave the plaque’s range while they’re still looking at the same piece. I’d like to let museums place several plaques around a single work so visitors can move between them without restarting the narration.

**Improve live answers.** The prototype currently has a short set of facts for each exhibit. I’d like to use retrieval-augmented generation (RAG) so the backend can look up passages from curator-approved material that relate to a visitor’s question and use them to answer it. I’d also like to test the full exchange on the glasses, measure how long visitors wait to hear a reply, and see where I can shorten that wait.

**Point to details that visitors ask about.** The pointing targets and annotations are currently hardcoded for each exhibit. For open-ended Q&A, the backend would need to work out which detail a visitor means from their question and locate it on the exhibit. If someone asks, “What’s that building in the background?”, the backend would need to find the building in the painting and tell the Lens where the guide should point and where to draw the highlight.

**Make the guide’s movements feel more natural.** I’d like to refine how the guide walks up to an exhibit, turns towards it, and points as it speaks. In particular, I want the guide to point just before it mentions a detail, giving visitors a moment to find it before the explanation continues.
