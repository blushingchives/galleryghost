# Museum Q&A implementation plan

## Hackathon build

The default Lens uses two prerecorded question buttons beside the guide at each exhibit. Keep **Q&A On** to show the buttons. **Narration** is independent. The judging path works with bundled audio and has no network or microphone dependency. The rest of this plan describes the retained live mode, which can be enabled through MuseumGuideMain’s `enableLiveQuestions` input after setup.

## Goal

Let a visitor ask an exhibit a spoken question without pressing a button for each turn. Narration and Q&A are independent. The visitor can walk quietly and ask questions, or keep the automatic tour on and interrupt it with a question. This plan updates the visitor flow and replaces the proposed n8n workflow with a custom Node.js backend. The current implementation and earlier decisions are recorded in the [design record](Museum-Design-Record.md).

## 1. Separate the controls and exhibit selection

Replace the current Start/Stop pair with two stateful UIKit controls in the existing look-down panel. Proposed defaults are **Narration Off** and **Q&A Off**. Keep their foreground rendering so furniture and walls cannot hide them. Add a small **Listening** indicator only while the microphone session is active. Show a brief unavailable state if speech or the backend fails. There is no per-question Ask button.

| Narration | Q&A | Behavior |
| --- | --- | --- |
| Off | Off | Quiet browsing, with QR scanning and ASR stopped. |
| On | Off | Automatic exhibit stories from bundled WAVs. ASR stays off. |
| Off | On | Exhibit selection still runs. Open a listening window at the active exhibit and play only answers. |
| On | On | Automatic narration plus hands-free questions. Resume the interrupted sentence after an answer when still at the same exhibit. |

Keep the existing **1-second selection**, **5-metre horizontal range**, angular priority for competing codes, and **0.25-second exit buffer**. Either toggle can keep exhibit detection running. Separate exhibit selection from the decision to start narration so Q&A-only mode can have an active exhibit. On leaving the radius or switching exhibits, clear the pending question and its follow-up context. A return visit starts the story from sentence one when Narration is on. 

Turn **Q&A Off** to cancel listening, pending answers, and answer playback. If a story was interrupted and Narration is still on at the same exhibit, resume from the interrupted sentence. Turn **Narration Off** to stop the story while preserving an active Q&A session. If the toggle is turned back on while an answer is playing, wait for the answer to end before beginning that exhibit’s story. [Current controls](../Scripts/MuseumGuideUI.ts) · [Current tour controller](../Scripts/MuseumGuideMain.ts)

## 2. Detect likely questions in the Lens

Reuse the [Snap ASR wrapper](../Scripts/MuseumSpeechInput.ts), with a small pure TypeScript filter that accepts a final transcript, the active exhibit’s name and detail aliases, and whether a prior answer exists for that exhibit. Keep the current 750 ms end-of-speech setting for the first test. Process partial transcripts only for temporary feedback if needed. Never send partial transcripts to the custom backend.

1. **Gate listening.** Start ASR only when Q&A is on and an exhibit is active. Start a fresh session when that exhibit changes. Invalidate old session callbacks when the visitor leaves, switches exhibits, turns Q&A off, or suspends the Lens.
2. **Normalize the final transcript.** Trim and collapse whitespace, normalize case for matching, and treat ASR punctuation as optional. Keep the original transcript for a submitted question. Ignore empty results and immediate duplicates for the same exhibit.
3. **Use question and request cues.** Accept clear questions beginning with words such as “what,” “where,” “why,” “how,” or “who,” and information requests such as “tell me about” or “explain.” Use exhibit names and detail aliases to recognize variants like “I wonder how he carved that.” Preserve short context-dependent follow-ups such as “Why?” if a recent answer exists. An exhibit keyword by itself does not turn a comment into a question.
4. **Reject obvious chatter locally.** Ignore fillers, comments, and clearly unrelated requests. “Where should we eat?” is a useful rejection case, but a rule set will not catch every unrelated question. Claude can decline likely questions that reach the server but fall outside the exhibit facts. 

| Transcript | Expected result |
| --- | --- |
| “how tall is he” at David | Send. The exhibit supplies the referent. |
| “tell me about his pose” at David | Send. This is an information request. |
| “where is Mount Fuji” at The Great Wave | Send or use the matching local recording. |
| “why” after the Fuji answer | Send with the previous exchange from this exhibit. |
| “why” with no previous exchange | Ignore or wait for a complete question. |
| “that sling is tiny” | Ignore. An exhibit keyword alone is insufficient. |
| “where should we eat” | Ignore as obvious unrelated chatter. |

Start with English rules for the prototype. Avoid claiming that the filter knows who the wearer is addressing. A question to a friend can still pass if it sounds relevant. Snap ASR receives microphone audio while listening. The Node server receives only transcripts that pass the filter, plus exhibit context. [Snap ASR](https://docs.lensstudio.com/develop/foundation/audio-and-voice/asr-module)

## 3. Manage interruptions and microphone rearming

Use explicit states for idle, listening, waiting for an answer, and playing an answer. Maintain narration playback state independently. Reuse the current ASR session guard and the controller’s exhibit and turn guards. Apply the guard to transcription, the text response, audio loading, and playback completion.

- **Start with Q&A-only mode.** Allow one active ASR session and one submitted question at a time. If a final transcript is rejected locally, rearm listening while the same exhibit remains active. Avoid a tight restart loop on microphone or network errors.
- **Add interruption during narration next.** Test listening while bundled narration plays, using Snap ASR’s voice profile and echo cancellation. Stop narration and remember its sentence only after a transcript passes the local filter. If the guide’s own speech frequently triggers the filter, limit listening to gaps between sentences until device tests show it can reliably listen during playback.
- **Stop ASR while answering.** Suspend listening as soon as a question is accepted and leave it off during generated or recorded answer audio. When playback completes, rearm listening if Q&A is still enabled. If narration was interrupted and is still enabled, replay the interrupted sentence. Keep the question and answer as follow-up context only for the active exhibit.
- **Handle invalidation.** Range exit, exhibit changes, Q&A Off, and Lens shutdown must cancel or ignore late callbacks. Turning narration off must not invalidate a valid Q&A turn. For an unsupported question or backend error, show brief feedback and recover to the appropriate listening or narration state.

## 4. Build the Node.js backend

Create the backend in a top-level `server/` folder beside `Assets/`. Keep it independently runnable and deployable. Use Anthropic’s Claude API for grounded text answers. Put the Claude credential in the server environment, for example `ANTHROPIC_API_KEY`. Keep the model configurable, use an API key from the credited Claude Console organization, and keep real secrets out of the repo. Acquire and configure a separate TTS provider for generated speech. Keep local recorded answers available before live TTS is connected. [Anthropic API credits](https://platform.claude.com/docs/en/about-claude/api-credits-for-subscribers)

Keep the two endpoint names and HTTPS base URL pattern used by the [Lens client](../Scripts/MuseumVoiceClient.ts):

| Route | Request and response |
| --- | --- |
| `POST museum-guide-ask` | Accept `mode`, `turnId`, `exhibitId`, `question`, optional `selectedDetailId`, and the last accepted exchange for this exhibit. Return `turnId`, `exhibitId`, `answer`, and an allowlisted `pointTo` or null. Define a structured no-answer response and update the Lens to skip playback for it. |
| `POST museum-guide-voice` | Accept the accepted answer and turn/exhibit identifiers. Return an `audio/wav` response from a recording, cached synthesis, or the configured TTS provider. |

Use `X-Museum-Demo` for the prototype, validate request sizes and exhibit IDs, cap answer length, rate-limit requests, and keep one small fact card plus at most one accepted exchange in the Claude prompt. Verify the returned pointing ID against the same exhibit facts. Avoid passing arbitrary client text into the TTS provider by validating it against the accepted answer for that turn, or carry a signed reference from the question response. Avoid logging transcripts or credentials by default. Record counts, latency, timeouts, and token totals instead.

Reuse the runtime exhibit IDs `great_wave`, `wheat_field_with_cypresses`, and `michelangelo_david`. Prepare David’s facts and map its sling cue to the runtime detail ID. The old n8n fixtures still contain T. rex data, so use the [current exhibit code](../Scripts/MuseumExhibits.ts) and bundled audio as the reference. Serve matching common answers from recordings or a cache before calling cloud speech synthesis. Keep a short text/status fallback if speech generation fails.

## 5. Build and verify in order

| Stage | Acceptance check |
| --- | --- |
| Local filter | Table-driven tests cover questions, request phrases, follow-ups, obvious chatter, final-versus-partial transcripts, and duplicates. Include examples that should be missed or rejected so the limitations are explicit. |
| Lens controls and local answers | In Preview, test all four toggle combinations. In Q&A-only mode, detect an exhibit, deliver a recorded answer through the same acceptance path, and verify no automatic introduction plays. Verify both off stops listening and scanning. |
| Node fixed mode | Exercise request validation, header auth, all three exhibit IDs, the text contract, and playable recorded WAVs. Test a failed and stale response. Adapt the [existing timing client](museum-voice/check-voice.mjs) to the Node base URL and current fixture data. |
| Claude text and live speech | Test one grounded fresh question, one follow-up, and one unsupported question. Verify pointing allowlists, the configured provider’s WAV output, and behavior when either provider times out. Measure the time from final transcript to text and to first audible speech. |
| Real SPECS | Walk past both paintings, ask while standing at David, talk to a friend, interrupt a story, turn Q&A off mid-request, and leave the radius before an answer arrives. Verify that the guide does not answer itself, no stale answer plays, and the local tour still works offline. |

The Lens changes and Node server are implemented. The first live voice options are Windows desktop speech and eSpeak NG for Linux. To complete live validation, supply the Anthropic API key through the server environment and deploy to an HTTPS endpoint reachable by the glasses. See the [server README](../../server/README.md). Measure which remarks the filter admits or misses on the glasses, especially when narration is playing.
