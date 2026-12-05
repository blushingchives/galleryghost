# Generate the AR museum guide voice clips

## Task for local Codex

Implement and run this plan on my Windows machine. Deliver the actual recordings for my Lens Studio SPECS demo. Work in a new folder called `Museum-Guide-Ballad` under the current directory. The only prerequisite files are the ones you create from this plan.

## Voice and API settings

Use the OpenAI Speech API at `POST https://api.openai.com/v1/audio/speech` with bearer authentication. Use model `gpt-4o-mini-tts`, voice `ballad`, and `response_format` set to `pcm`. Submit one request per row. Send only the spoken text as `input`. Put the following direction in the separate `instructions` field for every request. “Chill Surfer” describes the requested delivery.

> Use a chill surfer vibe. You're a warm, quietly curious museum guide speaking to one visitor standing beside you. Keep the pace relaxed and conversational. Give the visitor a moment to look where you're pointing. Use gentle emphasis and natural sentence endings. Read exactly the supplied words. Keep the recording dry and clean, with no greetings, filler, added slang, music, effects, or reverb. Pronounce Hokusai “hoh-koo-sigh,” Mount Fuji “Mount foo-jee,” Van Gogh “van goh,” Michelangelo “my-kul-AN-juh-loh,” and contrapposto “kon-truh-POHS-toh.” Read 1889 as “eighteen eighty-nine.”

## Recordings

| Filename | Spoken text |
|---|---|
| `the_scream-intro-01.wav` | Edvard Munch painted this version of The Scream in eighteen ninety-three. |
| `the_scream-intro-02.wav` | Follow the straight railing into the distance, then look up at the curves in the sky. |
| `the_scream-intro-03.wav` | Munch described sensing a scream pass through nature. Look at how those curves echo the shape of the figure. |
| `the_scream-answer.wav` | Look at the hands pressed against the sides of the head. The figure could be hearing a scream. Munch described sensing it pass through nature. |
| `the_scream-sky.wav` | Follow the red and orange bands above the horizon. They bend across the sky and echo the curves of the landscape and the figure. |
| `wheat_field_with_cypresses-intro-01.wav` | Look at the tall, dark trees on the right. They are cypresses. |
| `wheat_field_with_cypresses-intro-02.wav` | Van Gogh painted this landscape outdoors in 1889. |
| `wheat_field_with_cypresses-intro-03.wav` | He also sent his brother a drawing of the same view. |
| `wheat_field_with_cypresses-answer.wav` | The cypresses are the tall, dark trees on the right. Follow their pointed tops into the sky. |
| `wheat_field-foreground.wav` | The wheat field is the golden area across the bottom of the painting. Look for the curved brushstrokes that make the wheat seem to sway. |
| `david-intro-01.wav` | This is a scaled study cast of David, carved in marble by Michelangelo. |
| `david-intro-02.wav` | The original stands more than five metres tall, including its carved base. |
| `david-intro-03.wav` | Notice how David rests his weight on one leg and carries the sling over his left shoulder. |
| `david-answer.wav` | The sling crosses David’s left shoulder. Follow his raised left hand to find it. |
| `david-stance.wav` | David rests most of his weight on his right leg and relaxes his left. This shifted stance is called contrapposto, and it makes the figure look poised to move. |

## Generate and export

1. Create a local Python 3 generator. Read a fresh key from the process environment variable `OPENAI_API_KEY`. If it’s missing and a terminal is available, use Python’s `getpass.getpass()` for hidden entry. If the agent terminal cannot accept private input, provide the exact PowerShell command to run the generator interactively. Keep the key out of source files, command arguments, logs, and chat. Revoke the key previously pasted in chat before starting.
2. Write audio to a `clips` subfolder. The API's raw PCM output is signed 16-bit little-endian, mono, at 24,000 samples/second. Check for a successful HTTP response and a nonempty, even-length audio payload before decoding. Preserve sentence pauses. Trim excess silence only at clip boundaries, leaving around 120 ms at the beginning and 220 ms at the end. Keep quiet consonants intact.
3. Match the perceived loudness across clips. If FFmpeg is available, use two-pass loudness normalization targeting −19 LUFS and a true-peak ceiling of −1.5 dBTP. Otherwise use consistent active-speech RMS normalization with peak headroom. Export standard mono, 16-bit PCM WAV files at 24 kHz.
4. Save each completed clip atomically. On a rerun, validate existing clips and resume from the first missing or invalid recording. Stop on authentication or billing errors and report the API message without credentials. For temporary rate limits or server errors, use bounded retries and respect Retry-After.
5. Check all 15 exact filenames against the table. Open every WAV and verify one channel, 24,000 Hz, two bytes per sample, uncompressed PCM, and non-silent audio. Where playback is available, audition the clips containing the proper names and the year for pronunciation and cadence. State which checks you performed.
6. Package only the 15 WAVs at the root of `Museum-Guide-Ballad.zip`. Verify the archive opens, passes its CRC check, and contains exactly the expected filenames. Report the absolute paths to the ZIP and the individual clips.
