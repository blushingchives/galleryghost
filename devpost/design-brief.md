---
status: draft
prepared: 2026-12-06
---

# GalleryGhost design brief

GalleryGhost is a museum guide for SPECS. A visitor can listen to a short introduction, interrupt it to ask about something in the picture, and see exactly which detail the guide means. The tour takes place in one gallery with two works and one guide.

## The one spatial moment

A visitor stands in front of Hokusai’s *The Great Wave*. Halfway through the introduction, they pinch to interrupt. “Where’s Mount Fuji?” The guide turns toward the print and points. A faint ring settles around the tiny peak beneath the wave. With the peak still in sight, the visitor asks, “Why does it look so small?” After the answer, **Continue tour** picks up at the sentence they interrupted.

## Why it belongs on glasses

“What’s that?” is a useful question in a gallery because two people can look at the same thing. GalleryGhost gives that question a location. The visitor can indicate a detail with a pinch, and the guide can answer with a gesture on the same artwork. The visitor keeps looking at the picture throughout the exchange.

## Product or overlay

The artworks and their labels belong to the gallery. The Lens adds the guide, the pointing cue, and the tour controls. In desktop Preview, an invisible hit area on each frame identifies which work the visitor is facing. A separate physical trial would use one printed artwork image as a marker to check whether the highlight stays aligned as the viewpoint changes.

## Where things live

The guide has a standing spot beside each frame and a short walking route between them. From the visitor’s position, the guide’s body and raised arm should leave the picture visible. A small engagement ring belongs beside the label. The answer highlight sits directly on the detail being discussed.

| Artwork | Details the guide can point to | Question to try |
| --- | --- | --- |
| Katsushika Hokusai, *The Great Wave* | Mount Fuji, a boat, the wave crest | “Where’s Mount Fuji?” |
| Vincent van Gogh, *Wheat Field with Cypresses* | The cypresses, the wheat field, the clouds | “Which trees are the cypresses?” |

## Hands and input

On entry, **Guide me** enables introductions. **Browse quietly** leaves the visitor free to explore, with **Hear the story** available at a selected work. Both modes allow questions.

A pinch interrupts speech immediately. Aiming at a detail and pinching saves that detail before listening begins, so the visitor can turn toward the guide while asking “What’s that?” A separate **Ask** control handles general questions. In desktop Preview, clicking a preset question exercises the same answer, pointing, and resume sequence.

## When things show

- **Approach.** Looking at a nearby frame for about two seconds fills its engagement ring. Looking away early cancels selection. Once the work is selected, a glance at the guide lets the story continue.
- **Ask.** Pause the current sentence and show **Listening** while capturing a spoken question. As soon as the answer text is ready, show the caption and point to the detail. Speech can follow when its audio is ready.
- **Follow up or leave.** **Ask again** carries the last exchange into the next question. **Continue tour** restarts the paused sentence. Moving to the other work clears the previous highlight and cancels outstanding replies. On a return visit, **Replay** lets the visitor choose whether to hear the introduction again.

## Done criteria

1. In **Guide me**, glance at Hokusai and look away before the ring fills. The guide stays quiet. Face the frame again for two seconds and the guide takes its place beside the print and starts speaking.
2. Interrupt during the second sentence and select the Fuji question. Hear the answer and see the ring surround the mountain. Select **Continue tour** and hear the second sentence from its beginning.
3. In **Browse quietly**, approach Van Gogh and ask which trees are the cypresses. The guide highlights the trees. The introduction waits until the visitor selects **Hear the story**.
4. Start a question at Hokusai and engage Van Gogh while the reply is pending. The guide moves to Van Gogh. The old reply neither plays audio nor draws a ring on the new work.
5. Return to Hokusai and select **Replay**. The introduction starts at sentence one.

## Out of scope

The tour covers the two listed works and their six marked details. Open-ended recognition of unfamiliar art, navigation through an entire museum, and remembering visits across sessions are outside this design.

## Risks and open questions

For spoken Q&A, Snap ASR supplies a transcript. One n8n workflow sends the question, exhibit facts, and selected detail to Gemini and returns short answer text with a pointing target. A second workflow synthesizes the WAV. Each reply carries an exhibit ID and turn ID so a superseded reply can be discarded. Provider credentials stay in n8n.

Aim for a caption within three seconds and audible speech within five seconds of the visitor finishing a question. Measure both separately. Live transcription requires a device trial. The desktop walkthrough uses a tappable question and a local recording so the pointing and interruption behavior can be evaluated independently. At the normal viewing distance, check that the Fuji outline is easy to spot and still leaves the small peak visible.

## Build notes for CLAD
- Build for SPECS so it runs and can be demonstrated in Lens Studio's preview. No SPECS device is available.
- Use Spectacles Interaction Kit (SIK) and UI Kit for all interactions, so they work with the mouse in Interactive Preview and with LEAF.
- Build any stand-in exactly as described above, and keep it obvious in the scene.
- Use real-world scale in centimeters. Keep content inside the user's view during the main task.
- The display is additive: black renders as transparent. Don't rely on black or very dark content to be seen; keep text light and readable from where the user stands.
- Get the basic flow working first, then add detail.
- Write LEAF scenarios for each done criterion, run them in preview, and report which pass. Say which criteria have no test.
- Don't record, identify, or follow people.

## After the build: judge it
This part is for you, after CLAD finishes.

1. **Does it work?** Ask your agent which LEAF tests passed and which done criteria have no test.
2. **Walk around it.** Open the preview in Interactive Preview. Use WASD to move, Q and E to go down and up, and right-drag (or hold Shift) to look around. Clicking acts as a pinch. Stand where a user would and look at the task.
3. **Ask the three questions.**
   - Does it use what I'm looking at?
   - Does it put something in my space, where it belongs?
   - Does it free my hands or let me keep my eyes up?
   - Would it be just as good on a phone? If so, what would make it need the glasses?
4. **Check comfort.**
   - Everything I need is in view while I do the task. Nothing sits at the edges, behind me, or stuck to my face.
   - Every control is within reach of someone standing there.
   - Text reads easily from where I stand. No dark UI disappearing.
   - Things show when needed and get out of the way.
5. **Label what you know.** Write "logic proven" next to anything the tests and preview show working, and "feel unproven" next to anything only real glasses could tell you (comfort over time, real hand tracking, real recognition).
6. **Fix with design notes, not code.** Tell your agent what to change in design terms, for example: "Move the step card 15 cm lower and next to the pan. Make the Next button twice as big. Re-run the tests." If a fix takes under a minute, like nudging a panel, do it yourself in the scene.
7. **Submit.** Record a video under 3 minutes of your Lens in the preview, public on YouTube. Make your repo public with your Lens Studio project and this `devpost/` folder. Details are on the hackathon site: https://learn-specs.devpost.com/resources
