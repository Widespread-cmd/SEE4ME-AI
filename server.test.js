import assert from "node:assert/strict";
import test from "node:test";
import {
  classifyGeminiFailure,
  createHttpServer,
  publicGeminiFailureMessage,
} from "./server.js";

test("classifies common Gemini API failures", () => {
  assert.equal(classifyGeminiFailure(401), "configuration");
  assert.equal(classifyGeminiFailure(403), "configuration");
  assert.equal(classifyGeminiFailure(400), "request");
  assert.equal(classifyGeminiFailure(404), "request");
  assert.equal(classifyGeminiFailure(429), "quota");
  assert.equal(classifyGeminiFailure(503), "provider");
  assert.equal(classifyGeminiFailure(418), "unknown");
});

test("provides actionable public messages without provider details", () => {
  assert.match(publicGeminiFailureMessage("configuration"), /API key or access/);
  assert.match(publicGeminiFailureMessage("quota"), /quota or rate limit/);
  assert.match(publicGeminiFailureMessage("network"), /could not connect/);
  assert.match(
    publicGeminiFailureMessage("provider", 503),
    /server error \(HTTP 503\)/,
  );
  assert.doesNotMatch(
    publicGeminiFailureMessage("configuration"),
    /providerMessage|API_KEY/,
  );
});

test("returns a reference ID and redacts the API key from provider logs", async () => {
  const apiKey = "test-gemini-key";
  const originalApiKey = process.env.GEMINI_API_KEY;
  const originalProvider = process.env.AI_PROVIDER;
  const originalFetch = globalThis.fetch;
  const originalConsoleError = console.error;
  const logEntries = [];
  const server = createHttpServer();

  process.env.GEMINI_API_KEY = apiKey;
  process.env.AI_PROVIDER = "gemini";
  globalThis.fetch = async (url, options) => {
    if (url === "https://generativelanguage.googleapis.com/v1beta/interactions") {
      assert.equal(options.headers["x-goog-api-key"], apiKey);
      return new Response(
        JSON.stringify({
          error: {
            code: 503,
            status: "UNAVAILABLE",
            message: `Temporary provider failure: ${apiKey}`,
          },
        }),
        { status: 503, headers: { "Content-Type": "application/json" } },
      );
    }

    return originalFetch(url, options);
  };
  console.error = (entry) => logEntries.push(entry);

  try {
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    const response = await originalFetch(
      `http://127.0.0.1:${server.address().port}/api/voice-command`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ audio: "AQID", mimeType: "audio/webm" }),
      },
    );
    const body = await response.json();
    const logEntry = JSON.parse(logEntries[0]);

    assert.equal(response.status, 502);
    assert.match(body.error, /server error \(HTTP 503\)/);
    assert.equal(body.requestId, logEntry.requestId);
    assert.equal(logEntry.providerStatus, 503);
    assert.equal(logEntry.providerCode, "UNAVAILABLE");
    assert.match(logEntry.providerMessage, /\[REDACTED\]/);
    assert.doesNotMatch(logEntries[0], new RegExp(apiKey));
  } finally {
    await new Promise((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
    globalThis.fetch = originalFetch;
    console.error = originalConsoleError;
    if (originalApiKey === undefined) {
      delete process.env.GEMINI_API_KEY;
    } else {
      process.env.GEMINI_API_KEY = originalApiKey;
    }
    if (originalProvider === undefined) {
      delete process.env.AI_PROVIDER;
    } else {
      process.env.AI_PROVIDER = originalProvider;
    }
  }
});

test("returns a reference ID and configuration guidance when the API key is missing", async () => {
  const originalApiKey = process.env.GEMINI_API_KEY;
  const originalProvider = process.env.AI_PROVIDER;
  const originalConsoleError = console.error;
  const logEntries = [];
  const server = createHttpServer();

  delete process.env.GEMINI_API_KEY;
  process.env.AI_PROVIDER = "gemini";
  console.error = (entry) => logEntries.push(entry);

  try {
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    const response = await fetch(
      `http://127.0.0.1:${server.address().port}/api/voice-command`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ audio: "AQID", mimeType: "audio/webm" }),
      },
    );
    const body = await response.json();
    const logEntry = JSON.parse(logEntries[0]);

    assert.equal(response.status, 503);
    assert.match(body.error, /not configured.*GEMINI_API_KEY/);
    assert.equal(body.requestId, logEntry.requestId);
    assert.equal(logEntry.category, "configuration");
  } finally {
    await new Promise((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
    console.error = originalConsoleError;
    if (originalApiKey === undefined) {
      delete process.env.GEMINI_API_KEY;
    } else {
      process.env.GEMINI_API_KEY = originalApiKey;
    }
    if (originalProvider === undefined) {
      delete process.env.AI_PROVIDER;
    } else {
      process.env.AI_PROVIDER = originalProvider;
    }
  }
});

test("uses OpenAI for voice transcription, command parsing, and scene descriptions", async () => {
  const apiKey = "test-openai-key";
  const originalApiKey = process.env.OPENAI_API_KEY;
  const originalProvider = process.env.AI_PROVIDER;
  const originalFetch = globalThis.fetch;
  const server = createHttpServer();
  const requests = [];

  process.env.OPENAI_API_KEY = apiKey;
  process.env.AI_PROVIDER = "openai";
  globalThis.fetch = async (url, options) => {
    if (url === "https://api.openai.com/v1/audio/transcriptions") {
      assert.equal(options.headers.Authorization, `Bearer ${apiKey}`);
      assert.equal(options.body.get("model"), "gpt-transcribe");
      requests.push("transcription");
      return new Response(JSON.stringify({ text: "Take a picture" }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }

    if (url === "https://api.openai.com/v1/responses") {
      assert.equal(options.headers.Authorization, `Bearer ${apiKey}`);
      const request = JSON.parse(options.body);
      assert.equal(request.model, "gpt-6.2-astra");
      const schemaName = request.text.format.name;
      if (schemaName === "voice_command") {
        assert.match(request.input[1].content, /Take a picture/);
        requests.push("command");
        return new Response(
          JSON.stringify({
            output_text: "```json\n" +
              JSON.stringify({
                action: "capture_image",
                language: "en",
              }) +
              "\n```",
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }

      assert.equal(schemaName, "scene_description");
      assert.equal(
        request.input[1].content[1].image_url,
        "data:image/jpeg;base64,AQID",
      );
      requests.push("vision");
      return new Response(
        JSON.stringify({
          output_text: JSON.stringify({ description: "A test scene." }),
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    }

    return originalFetch(url, options);
  };

  try {
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    const baseUrl = `http://127.0.0.1:${server.address().port}`;
    const voiceResponse = await originalFetch(`${baseUrl}/api/voice-command`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ audio: "AQID", mimeType: "audio/webm" }),
    });
    const voiceResult = await voiceResponse.json();

    assert.equal(voiceResponse.status, 200);
    assert.deepEqual(voiceResult, {
      action: "capture_image",
      language: "en",
      languageName: "English",
      transcript: "Take a picture",
    });

    const visionResponse = await originalFetch(
      `${baseUrl}/api/describe-scene`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          imageData: "data:image/jpeg;base64,AQID",
          language: "en",
        }),
      },
    );
    const visionResult = await visionResponse.json();

    assert.equal(visionResponse.status, 200);
    assert.deepEqual(visionResult, { description: "A test scene." });
    assert.deepEqual(requests, ["transcription", "command", "vision"]);
  } finally {
    await new Promise((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
    globalThis.fetch = originalFetch;
    if (originalApiKey === undefined) {
      delete process.env.OPENAI_API_KEY;
    } else {
      process.env.OPENAI_API_KEY = originalApiKey;
    }
    if (originalProvider === undefined) {
      delete process.env.AI_PROVIDER;
    } else {
      process.env.AI_PROVIDER = originalProvider;
    }
  }
});
