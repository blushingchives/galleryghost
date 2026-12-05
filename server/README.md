# Museum Q&A server

The server uses Node.js 24 or newer and has no package dependencies. It serves fixed recordings without API credentials. Live answers use the Claude Messages API. New speech uses an installed Windows desktop voice on Windows or `espeak-ng` on Linux. Keep the repository's audio assets with the server when deploying so fixed answers continue to work.

## Run locally

Copy `.env.example` to `.env` in this folder and set a random `MUSEUM_DEMO_TOKEN` of at least 16 characters. The server binds to `127.0.0.1:8095` by default.

```powershell
node --env-file=server/.env server/index.mjs
```

Run the automated fixtures from the repository root with `node --test server/qa.test.mjs`. They run on loopback and do not call Claude. The server exposes `GET /health` and the two POST endpoints under `/webhook/`. The fixed path returns a recorded answer for each of the three exhibits. The live path returns an accepted answer and a short-lived signed token required for live speech. Both POST routes use the `X-Museum-Demo` header. The shared demo token is for prototype access only.

## Enable live answers

Add your credited Claude Console organization's key as `ANTHROPIC_API_KEY` in the local `.env` or the host's secret settings. It never belongs in Lens Studio. Set `ANTHROPIC_MODEL` if your account needs another model. The default is Claude Haiku 4.5. On Linux, install `espeak-ng` on the host for synthesized speech. On Windows, the server account needs access to an installed desktop speech voice. Set `MUSEUM_TTS` to `windows`, `espeak`, or `disabled` to override the default. Disabled still allows fixed recordings and text replies.

For a headset test, put the server behind HTTPS reachable from the glasses. In the Lens Studio Inspector on **MuseumGuideMain**, set `webhookBase` to the deployed shared base ending in `/webhook/`, and set `demoToken` to the matching prototype token. The local server URL is for workstation tests. The Lens' common prerecorded answers work without a configured backend. Speech recognition still uses Snap ASR.

See the [Q&A plan](../Assets/MuseumSource/Museum-QnA-Implementation-Plan.md) for the visitor flow. The Node test suite mocks the live model provider and verifies the request contract, fixed audio, and token binding. It does not establish device microphone behavior or live provider availability.
