# SEE4ME AI

SEE4ME can use Gemini (the default) or OpenAI to recognize spoken commands in
English, French, or Spanish and describe a captured image. Provider API keys
stay in the local Node server and are never placed in browser code.

## Setup

1. Install Node.js 22 or newer.
2. Create an API key for your chosen provider:
   - Gemini: [Google AI Studio](https://aistudio.google.com/apikey)
   - OpenAI: [OpenAI API keys](https://platform.openai.com/api-keys)
3. In this folder, copy `.env.example` to `.env` and keep it private. Gemini is
   the default. To use OpenAI, add these settings to `.env`:

   ```dotenv
   AI_PROVIDER=openai
   OPENAI_API_KEY=your_openai_api_key
   OPENAI_TRANSCRIPTION_MODEL=gpt-transcribe
   OPENAI_COMMAND_MODEL=gpt-6.2-astra
   OPENAI_VISION_MODEL=gpt-6.2-astra
   ```

   OpenAI API usage is billed separately from a ChatGPT subscription. Existing
   Gemini settings can remain in `.env`; `AI_PROVIDER` selects the provider.
4. Open a terminal in this folder and run:

   ```powershell
   npm.cmd start
   ```

5. Open <http://localhost:3000>.

When the page loads, SEE4ME requests microphone access. If you grant permission,
it says “Ready to serve,” then listens in up-to-seven-second segments and
handles voice commands in English, French, or Spanish. If access is denied or
unavailable, use **Enable Voice Mode** to try again after resolving the browser
permission or HTTPS/localhost requirement. Supported commands include
starting/stopping the camera, taking a photo, describing the surroundings,
repeating the last description, asking for help, and saying “stop listening.”
Press **Disable Voice Mode** at any time to stop.

While voice mode is enabled, each recorded audio segment is sent to the
configured provider automatically. With OpenAI, each voice segment is
transcribed and then classified as a command. A photo is sent only when you
request a description. The selected provider processes the media to answer.
AI descriptions can be incorrect or incomplete; do not rely on them for
safety-critical decisions.

Camera and microphone access require `localhost` or HTTPS and browser
permission. If you change the API key or model settings, restart the server.
AI errors display an HTTP status and, when available, a reference ID. A 503
configuration message identifies the missing provider API key; add the
appropriate key to `.env` and restart the server. An upstream provider HTTP 503
may be returned to the browser as HTTP 502; use the displayed reference ID to
find the matching `ai_request_failed` JSON entry in the server output. That
entry includes provider status and error code without logging the API key or
media.

Run the focused server tests with `npm test`.
