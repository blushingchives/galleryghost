import assert from "node:assert/strict";
import { once } from "node:events";
import { test } from "node:test";
import { createMuseumServer, claudeAnswer } from "./index.mjs";
import { exhibits } from "./exhibits.mjs";
import { EXHIBITS } from "../Assets/Scripts/MuseumExhibits.ts";
import { isLikelyQuestion } from "../Assets/Scripts/MuseumQuestionFilter.ts";

const token = "test-fixture-token-123";
const config = {token, model: "test-model", speech: "disabled"};

async function withServer(services, run) {
  const server = createMuseumServer(config, services);
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const base = "http://127.0.0.1:" + server.address().port + "/webhook/museum-guide-";
  try {
    await run((route, body, auth = token) => fetch(base + route, {
      method: "POST", headers: {"Content-Type": "application/json", "X-Museum-Demo": auth}, body: JSON.stringify(body),
    }));
  } finally {
    await new Promise(resolve => server.close(resolve));
  }
}

test("fixed answers and WAVs work without credentials for all three exhibits", async () => {
  await withServer({}, async post => {
    for (const [exhibitId, exhibit] of Object.entries(exhibits)) {
      const request = {exhibitId, turnId: 1, mode: "fixed", question: "Where is that detail?"};
      assert.equal((await post("ask", request, "incorrect")).status, 401);
      const reply = await post("ask", request);
      assert.equal(reply.status, 200);
      const answer = await reply.json();
      assert.equal(answer.answer, exhibit.answer);
      assert.equal(answer.pointTo, exhibit.pointTo);
      const result = await post("voice", {...request, ...answer});
      assert.equal(result.headers.get("content-type"), "audio/wav");
      const wav = Buffer.from(await result.arrayBuffer());
      assert.equal(wav.toString("ascii", 0, 4), "RIFF");
      assert.equal(wav.toString("ascii", 8, 12), "WAVE");
    }
    const unavailable = await post("ask", {exhibitId: "great_wave", turnId: 2, mode: "live", question: "Is the figure screaming?"});
    assert.equal(unavailable.status, 503);
  });
});

test("live speech is bound to a current answer and turn", async () => {
  const request = {exhibitId: "michelangelo_david", turnId: 7, mode: "live", question: "How tall is David?"};
  let clock = 60000;
  let speechCalls = 0;
  await withServer({
    now: () => clock,
    answer: async () => ({answer: "The original is about 5.17 metres tall.", pointTo: null}),
    speak: async () => {speechCalls++; return Buffer.from("test audio");},
  }, async post => {
    const reply = await (await post("ask", request)).json();
    const voice = {...request, ...reply};
    assert.equal((await post("voice", {...voice, answer: "Different text"})).status, 403);
    assert.equal((await post("voice", {...voice, turnId: 8})).status, 403);
    assert.equal((await post("voice", voice)).status, 200);
    clock += 61000;
    assert.equal((await post("voice", voice)).status, 403);
    assert.equal(speechCalls, 1);
  });
});

test("Claude request receives exhibit facts and validates the pointing target", async () => {
  const request = {exhibitId: "great_wave", question: "Is the figure screaming?", lastExchange: {exhibitId: "michelangelo_david", question: "How tall?", answer: "Five metres."}};
  const reply = await claudeAnswer(request, exhibits.great_wave, config, async (_url, init) => {
    const body = JSON.parse(init.body), context = JSON.parse(body.messages[0].content);
    assert.equal(context.lastExchange, null);
    assert.equal(context.title, "The Scream");
    assert.equal(context.question, request.question);
    return {ok: true, json: async () => ({content: [{type: "text", text: '{"answer":"Look at the hands.","pointTo":"tail"}'}]})};
  });
  assert.deepEqual(reply, {answer: "Look at the hands.", pointTo: null});
});

test("Lens filter accepts information requests and blocks obvious chatter", () => {
  const david = EXHIBITS.find(exhibit => exhibit.id === "michelangelo_david");
  for (const q of ["How tall is he", "tell me about his pose", "I wonder how he carved that", "  Um, where is his sling? "]) {
    assert.equal(isLikelyQuestion(q, david, false), true, q);
  }
  for (const q of ["Where should we eat", "That sling is tiny", "I like the marble", "", "Why"]) {
    assert.equal(isLikelyQuestion(q, david, false), false, q);
  }
  assert.equal(isLikelyQuestion("Why?", david, true), true);
});
