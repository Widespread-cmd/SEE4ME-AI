const LANGUAGE_LOCALES = {
  en: "en-US",
  fr: "fr-FR",
  es: "es-ES",
  pcm: "en-NG",
  yo: "yo-NG",
  ha: "ha-NG",
  ig: "ig-NG",
};

const LANGUAGE_LABELS = {
  en: "English",
  fr: "French",
  es: "Spanish",
  pcm: "Nigerian Pidgin",
  yo: "Yoruba",
  ha: "Hausa",
  ig: "Igbo",
};

const VOICE_MESSAGES = {
  en: {
    welcome: "Welcome to SEE4ME AI. Say start camera, take a photo, describe my surroundings, or start Naira detection.",
    voiceModeDisabled: "Voice mode disabled.",
    cameraStarted: "Camera started.",
    cameraFailed: "I could not start the camera. Check the browser permission.",
    photoCaptured: "Photo captured.",
    cameraRequired: "Start the camera before taking a photo.",
    listening: "Listening. Speak in your selected language.",
    processing: "Checking your voice command...",
    descriptionReady: "Description ready.",
    descriptionFailed: "I could not describe that image. Please try again.",
    noSpeech: "I could not hear a command. Please try again.",
    unknown: "I did not recognize that command. Try starting the camera, taking a photo, describing your surroundings, or starting or stopping Naira detection.",
    stopped: "Camera stopped.",
    nairaStarted: "Naira detection started. Hold one note steady in front of the camera.",
    nairaStopped: "Naira detection stopped.",
    nairaCameraRequired: "Start the camera before starting Naira detection.",
    nairaUncertain: "I can see a possible Naira note, but I cannot identify the denomination clearly.",
    nairaNotSeen: "No Naira note identified.",
    nairaDetected: (value) => `${value} Naira note detected.`,
    nairaUnavailable: "Naira recognition is temporarily unavailable. Detection has stopped to avoid repeated failed requests. Please try again later.",
  },
  fr: {
    welcome: "Bienvenue sur SEE4ME AI. Dites démarrer la caméra, prendre une photo, décrire ce qui vous entoure ou démarrer la détection des billets nairas.",
    voiceModeDisabled: "Mode vocal désactivé.",
    cameraStarted: "La caméra a démarré.",
    cameraFailed: "Je n'ai pas pu démarrer la caméra. Vérifiez l'autorisation du navigateur.",
    photoCaptured: "Photo prise.",
    cameraRequired: "Démarrez la caméra avant de prendre une photo.",
    listening: "Je vous écoute. Parlez en anglais, français ou espagnol.",
    processing: "Vérification de votre commande vocale...",
    descriptionReady: "Description prête.",
    descriptionFailed: "Je n'ai pas pu décrire cette image. Veuillez réessayer.",
    noSpeech: "Je n'ai pas entendu de commande. Veuillez réessayer.",
    unknown: "Je n'ai pas reconnu cette commande. Essayez de démarrer la caméra, de prendre une photo, de décrire votre environnement ou de démarrer ou arrêter la détection des billets nairas.",
    stopped: "Caméra arrêtée.",
    nairaStarted: "La détection des billets nairas a commencé. Tenez un billet immobile devant la caméra.",
    nairaStopped: "Détection des billets nairas arrêtée.",
    nairaCameraRequired: "Démarrez la caméra avant la détection des billets.",
    nairaUncertain: "Je vois peut-être un billet naira, mais je ne peux pas identifier clairement sa valeur.",
    nairaNotSeen: "Aucun billet naira identifié.",
    nairaDetected: (value) => `Billet de ${value} nairas détecté.`,
    nairaUnavailable: "La reconnaissance des billets nairas est temporairement indisponible. La détection a été arrêtée pour éviter les échecs répétés. Veuillez réessayer plus tard.",
  },
  es: {
    welcome: "Bienvenido a SEE4ME AI. Di iniciar cámara, tomar una foto, describir mi entorno o iniciar la detección de billetes de naira.",
    voiceModeDisabled: "Modo de voz desactivado.",
    cameraStarted: "La cámara está activa.",
    cameraFailed: "No pude iniciar la cámara. Comprueba el permiso del navegador.",
    photoCaptured: "Foto capturada.",
    cameraRequired: "Inicia la cámara antes de tomar una foto.",
    listening: "Te escucho. Habla en inglés, francés o español.",
    processing: "Comprobando tu comando de voz...",
    descriptionReady: "Descripción lista.",
    descriptionFailed: "No pude describir esa imagen. Inténtalo de nuevo.",
    noSpeech: "No escuché ningún comando. Inténtalo de nuevo.",
    unknown: "No reconocí ese comando. Prueba a iniciar la cámara, tomar una foto, describir tu entorno o iniciar o detener la detección de billetes de naira.",
    stopped: "Cámara detenida.",
    nairaStarted: "Detección de naira iniciada. Mantén un billete quieto frente a la cámara.",
    nairaStopped: "Detección de naira detenida.",
    nairaCameraRequired: "Inicia la cámara antes de detectar billetes.",
    nairaUncertain: "Puede que haya un billete de naira, pero no puedo identificar su valor con claridad.",
    nairaNotSeen: "No se identificó ningún billete de naira.",
    nairaDetected: (value) => `Billete de ${value} nairas detectado.`,
    nairaUnavailable: "El reconocimiento de nairas no está disponible temporalmente. La detección se ha detenido para evitar solicitudes fallidas repetidas. Inténtalo más tarde.",
  },
};

function getVoiceMessages() {
  // The core status-message dictionary is currently fully localized for English,
  // French and Spanish. AI-generated scene/Naira descriptions use the selected language.
  return VOICE_MESSAGES[detectedLanguage] || VOICE_MESSAGES.en;
}

let detectedLanguage = "en";
const languageSelect = document.getElementById("languageSelect");
let mediaRecorder = null;
let voiceStream = null;
let voiceTimer = null;
let voiceModeEnabled = false;
let isSpeaking = false;
let isStartingVoiceCommand = false;
let voiceCommandProcessing = false;
let capturedImageData = null;
let lastDescription = "";
let speechToken = 0;

let nairaDetectionEnabled = false;
let nairaDetectionTimer = null;
let nairaRequestInFlight = false;
let lastAnnouncedDenomination = null;
let candidateDenomination = null;
let candidateCount = 0;
let noNoteCount = 0;
const discardedRecorders = new WeakSet();

const statusElement = document.getElementById("status");
const voiceStatus = document.getElementById("voiceStatus");
const voiceCommandButton = document.getElementById("voiceCommandButton");
const nairaRecognitionButton = document.getElementById("nairaRecognitionButton");
const stopNairaRecognitionButton = document.getElementById("stopNairaRecognitionButton");
const nairaStatus = document.getElementById("nairaStatus");
const nairaResult = document.getElementById("nairaResult");

function resumeVoiceRecording() {
  if (
    voiceModeEnabled &&
    voiceStream &&
    !isSpeaking &&
    !voiceCommandProcessing &&
    (!mediaRecorder || mediaRecorder.state === "inactive")
  ) {
    startVoiceRecording(voiceStream);
  }
}

function speak(message, language = detectedLanguage) {
  if (!("speechSynthesis" in window)) {
    statusElement.textContent = "Speech output is not supported in this browser.";
    return Promise.resolve();
  }

  const token = ++speechToken;
  isSpeaking = true;

  if (voiceModeEnabled && mediaRecorder?.state === "recording") {
    finishVoiceRecording(true);
  }

  window.speechSynthesis.cancel();

  const speech = new SpeechSynthesisUtterance(message);
  const requestedLocale = LANGUAGE_LOCALES[language] || LANGUAGE_LOCALES.en;
  const availableVoices = window.speechSynthesis.getVoices();
  const matchingVoice = availableVoices.find((voice) =>
    voice.lang.toLowerCase().startsWith(requestedLocale.toLowerCase().split("-")[0])
  );
  const fallbackVoice = availableVoices.find((voice) =>
    voice.lang.toLowerCase().startsWith("en")
  );

  if (matchingVoice) {
    speech.voice = matchingVoice;
    speech.lang = matchingVoice.lang;
  } else if (language !== "en" && fallbackVoice) {
    speech.voice = fallbackVoice;
    speech.lang = fallbackVoice.lang;
    if (voiceStatus) {
      voiceStatus.textContent = `No installed ${LANGUAGE_LABELS[language]} speech voice was found. The response text remains in ${LANGUAGE_LABELS[language]}, but spoken output is using an English voice.`;
    }
  } else {
    speech.lang = requestedLocale;
  }
  speech.rate = 0.9;

  return new Promise((resolve) => {
    let finished = false;
    let timeout;

    const finish = () => {
      if (finished) return;
      finished = true;
      window.clearTimeout(timeout);

      if (token === speechToken) {
        isSpeaking = false;
        resumeVoiceRecording();
      }
      resolve();
    };

    speech.addEventListener("end", finish, { once: true });
    speech.addEventListener("error", finish, { once: true });
    timeout = window.setTimeout(finish, 30000);
    window.speechSynthesis.speak(speech);
  });
}

function setDetectedLanguage(language) {
  if (Object.prototype.hasOwnProperty.call(LANGUAGE_LOCALES, language)) {
    detectedLanguage = language;
    document.documentElement.lang = LANGUAGE_LOCALES[language];
    if (languageSelect && languageSelect.value !== language) {
      languageSelect.value = language;
    }
  }
}

async function requestApi(path, body) {
  const response = await fetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  const responseText = await response.text();
  let result;

  try {
    result = responseText ? JSON.parse(responseText) : null;
  } catch {
    throw new Error(`The server returned an invalid response (HTTP ${response.status}).`);
  }

  if (!result || typeof result !== "object" || Array.isArray(result)) {
    throw new Error(`The server returned an invalid response (HTTP ${response.status}).`);
  }

  if (!response.ok) {
    const message = typeof result.error === "string"
      ? result.error
      : "The AI service request failed.";
    const reference = result.requestId ? `; Reference: ${result.requestId}` : "";
    throw new Error(`${message} (HTTP ${response.status}${reference})`);
  }

  return result;
}

async function startCamera() {
  const video = document.getElementById("camera");

  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    statusElement.textContent = "Camera access requires HTTPS or localhost and a supported browser.";
    return false;
  }

  if (video.srcObject?.active) return true;

  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: "environment" },
      audio: false,
    });

    video.srcObject = stream;
    capturedImageData = null;
    statusElement.textContent = getVoiceMessages().cameraStarted;
    await speak(getVoiceMessages().cameraStarted);
    return true;
  } catch (error) {
    console.error("Camera access failed:", error);
    statusElement.textContent = getVoiceMessages().cameraFailed;
    await speak(getVoiceMessages().cameraFailed);
    return false;
  }
}

async function stopCamera() {
  await stopNairaDetection(false);
  const video = document.getElementById("camera");

  if (video.srcObject) {
    video.srcObject.getTracks().forEach((track) => track.stop());
    video.srcObject = null;
  }

  statusElement.textContent = getVoiceMessages().stopped;
  await speak(getVoiceMessages().stopped);
}

async function captureImage() {
  const video = document.getElementById("camera");
  const canvas = document.getElementById("canvas");
  const capturedImage = document.getElementById("capturedImage");

  if (!video.videoWidth || !video.videoHeight) {
    statusElement.textContent = getVoiceMessages().cameraRequired;
    await speak(getVoiceMessages().cameraRequired);
    return false;
  }

  const scale = Math.min(1, 1280 / video.videoWidth, 1280 / video.videoHeight);
  canvas.width = Math.round(video.videoWidth * scale);
  canvas.height = Math.round(video.videoHeight * scale);
  canvas.getContext("2d").drawImage(video, 0, 0, canvas.width, canvas.height);

  capturedImageData = canvas.toDataURL("image/jpeg", 0.88);
  capturedImage.src = capturedImageData;
  capturedImage.classList.add("visible");

  document.getElementById("sceneDescription").textContent =
    "Image captured. Request a description to analyze it.";
  statusElement.textContent = getVoiceMessages().photoCaptured;
  await speak(getVoiceMessages().photoCaptured);
  return true;
}

async function describeScene() {
  const descriptionElement = document.getElementById("sceneDescription");
  const video = document.getElementById("camera");
  const button = document.getElementById("describeSceneButton");

  if (!capturedImageData) {
    if (!video.videoWidth) {
      descriptionElement.textContent =
        "Start the camera and capture an image before requesting a description.";
      return;
    }
    if (!(await captureImage())) return;
  }

  button.disabled = true;
  descriptionElement.textContent =
    "Sending the captured image to the configured AI service for analysis...";

  try {
    const result = await requestApi("/api/describe-scene", {
      imageData: capturedImageData,
      language: detectedLanguage,
    });
    lastDescription = result.description;
    descriptionElement.textContent = result.description;
    statusElement.textContent = getVoiceMessages().descriptionReady;
    await speak(result.description);
  } catch (error) {
    console.error("Scene description failed:", error);
    descriptionElement.textContent = error.message;
    statusElement.textContent = getVoiceMessages().descriptionFailed;
    await speak(getVoiceMessages().descriptionFailed);
  } finally {
    button.disabled = false;
  }
}

function formatDenomination(value) {
  const values = {
    "5": "₦5",
    "10": "₦10",
    "20": "₦20",
    "50": "₦50",
    "100": "₦100",
    "200": "₦200",
    "500": "₦500",
    "1000": "₦1,000",
  };
  return values[String(value)] || null;
}

function updateNairaResult(text) {
  if (nairaResult && nairaResult.textContent !== text) {
    nairaResult.textContent = text;
  }
}

async function runNairaRecognitionCheck() {
  if (!nairaDetectionEnabled || nairaRequestInFlight) return;

  const video = document.getElementById("camera");
  if (!video.videoWidth || !video.videoHeight) return;

  nairaRequestInFlight = true;
  nairaStatus.textContent = "Checking the camera image for a Naira note...";

  try {
    // Use a separate canvas so this feature cannot interfere with normal photo capture.
    const scanCanvas = document.createElement("canvas");
    const scale = Math.min(1, 960 / video.videoWidth, 960 / video.videoHeight);
    scanCanvas.width = Math.max(1, Math.round(video.videoWidth * scale));
    scanCanvas.height = Math.max(1, Math.round(video.videoHeight * scale));
    scanCanvas.getContext("2d").drawImage(video, 0, 0, scanCanvas.width, scanCanvas.height);

    const imageData = scanCanvas.toDataURL("image/jpeg", 0.78);
    const result = await requestApi("/api/recognize-naira", {
      imageData,
      language: detectedLanguage,
    });

    if (!nairaDetectionEnabled) return;

    if (result.isNaira && result.denomination && result.denomination !== "unknown") {
      noNoteCount = 0;
      const denomination = String(result.denomination);
      const display = result.displayDenomination || formatDenomination(denomination);

      updateNairaResult(
        `${display} detected. Confidence reported by the AI: ${result.confidence || "not specified"}. ${result.description || ""}`
      );
      nairaStatus.textContent = "Naira note found. Checking for a stable denomination...";

      if (candidateDenomination === denomination) {
        candidateCount += 1;
      } else {
        candidateDenomination = denomination;
        candidateCount = 1;
      }

      // Require two matching checks before announcing, reducing one-frame mistakes.
      if (candidateCount >= 2 && lastAnnouncedDenomination !== denomination) {
        lastAnnouncedDenomination = denomination;
        const announcement = ["en", "fr", "es"].includes(detectedLanguage)
          ? getVoiceMessages().nairaDetected(display)
          : (result.description || `${display} Naira note detected.`);
        await speak(announcement);
        if (nairaDetectionEnabled) {
          nairaStatus.textContent = "Detection is active. Hold up another note when ready.";
        }
      }
    } else if (result.isNaira) {
      candidateDenomination = null;
      candidateCount = 0;
      noNoteCount = 0;
      updateNairaResult(result.description || getVoiceMessages().nairaUncertain);
      nairaStatus.textContent = "A possible Naira note is visible, but its denomination is uncertain.";
    } else {
      candidateDenomination = null;
      candidateCount = 0;
      noNoteCount += 1;
      updateNairaResult(getVoiceMessages().nairaNotSeen);
      nairaStatus.textContent = "Detection is active. Hold one note in view.";

      // A brief disappearance allows the same note to be announced if presented again.
      if (noNoteCount >= 2) {
        lastAnnouncedDenomination = null;
      }
    }
  } catch (error) {
    console.error("Naira recognition failed:", error);

    // A failed request means every configured provider has been exhausted
    // for this scan. Pause detection instead of repeatedly sending images.
    if (nairaDetectionEnabled) {
      const unavailableMessage = getVoiceMessages().nairaUnavailable;
      void stopNairaDetection(false);
      nairaStatus.textContent = unavailableMessage;
      updateNairaResult(`${unavailableMessage} Details: ${error.message}`);
      statusElement.textContent = "Naira recognition paused because AI providers are unavailable.";
      await speak(unavailableMessage);
    }
  } finally {
    nairaRequestInFlight = false;
  }
}

async function startNairaDetection() {
  if (nairaDetectionEnabled) return;

  const video = document.getElementById("camera");
  if (!video.srcObject?.active) {
    const started = await startCamera();
    if (!started) {
      nairaStatus.textContent = getVoiceMessages().nairaCameraRequired;
      await speak(getVoiceMessages().nairaCameraRequired);
      return;
    }
  }

  nairaDetectionEnabled = true;
  nairaRecognitionButton.disabled = true;
  nairaRecognitionButton.setAttribute("aria-pressed", "true");
  stopNairaRecognitionButton.disabled = false;
  candidateDenomination = null;
  candidateCount = 0;
  noNoteCount = 0;
  lastAnnouncedDenomination = null;

  nairaStatus.textContent = getVoiceMessages().nairaStarted;
  updateNairaResult("Waiting for a Naira note...");
  statusElement.textContent = "Smart Naira Recognition is active.";

  await speak(getVoiceMessages().nairaStarted);

  if (!nairaDetectionEnabled) return;
  void runNairaRecognitionCheck();
  // A 25-second interval keeps image traffic within modest free-tier limits.
  nairaDetectionTimer = window.setInterval(() => {
    void runNairaRecognitionCheck();
  }, 25000);
}

async function stopNairaDetection(announce = true) {
  const wasEnabled = nairaDetectionEnabled;
  nairaDetectionEnabled = false;

  if (nairaDetectionTimer) {
    window.clearInterval(nairaDetectionTimer);
    nairaDetectionTimer = null;
  }

  nairaRecognitionButton.disabled = false;
  nairaRecognitionButton.setAttribute("aria-pressed", "false");
  stopNairaRecognitionButton.disabled = true;
  nairaStatus.textContent = getVoiceMessages().nairaStopped;

  if (announce && wasEnabled) {
    await speak(getVoiceMessages().nairaStopped);
  }
}

function chooseRecordingMimeType() {
  const candidates = [
    "audio/webm;codecs=opus",
    "audio/ogg;codecs=opus",
    "audio/mp4",
    "audio/webm",
    "audio/ogg",
  ];
  return candidates.find((type) => MediaRecorder.isTypeSupported(type)) || "";
}

async function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result;
      resolve(dataUrl.slice(dataUrl.indexOf(",") + 1));
    };
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

async function processVoiceCommand(audioBlob) {
  if (!audioBlob.size) {
    voiceStatus.textContent = getVoiceMessages().listening;
    return;
  }

  voiceStatus.textContent = getVoiceMessages().processing;

  try {
    const audio = await blobToBase64(audioBlob);
    const result = await requestApi("/api/voice-command", {
      audio,
      mimeType: audioBlob.type.split(";")[0] || "audio/webm",
      preferredLanguage: detectedLanguage,
    });

    setDetectedLanguage(result.language);
    if (result.transcript) {
      voiceStatus.textContent =
        `Detected ${result.languageName}. Heard: “${result.transcript}”`;
    }
    await executeVoiceAction(result.action);
  } catch (error) {
    console.error("Voice command failed:", error);
    voiceStatus.textContent = error.message;
    await speak(error.message);
  }
}

async function executeVoiceAction(action) {
  const messages = getVoiceMessages();

  switch (action) {
    case "start_camera":
      await startCamera();
      break;
    case "capture_image":
      await captureImage();
      break;
    case "describe_scene":
      await describeScene();
      break;
    case "stop_camera":
      await stopCamera();
      break;
    case "start_naira_detection":
      await startNairaDetection();
      break;
    case "stop_naira_detection":
      await stopNairaDetection(true);
      break;
    case "stop_listening":
      stopVoiceMode();
      await speak(messages.voiceModeDisabled);
      break;
    case "repeat":
      if (lastDescription) {
        await speak(lastDescription);
      } else {
        voiceStatus.textContent = messages.unknown;
        await speak(messages.unknown);
      }
      break;
    case "help":
      await speak(messages.welcome);
      break;
    default:
      voiceStatus.textContent = messages.unknown;
      await speak(messages.unknown);
  }
}

function finishVoiceRecording(discard = false) {
  if (voiceTimer) {
    window.clearTimeout(voiceTimer);
    voiceTimer = null;
  }

  if (mediaRecorder && mediaRecorder.state !== "inactive") {
    if (discard) discardedRecorders.add(mediaRecorder);
    mediaRecorder.stop();
  }
}

function stopVoiceMode() {
  voiceModeEnabled = false;
  voiceCommandButton.setAttribute("aria-pressed", "false");
  finishVoiceRecording(true);

  if (voiceStream) {
    voiceStream.getTracks().forEach((track) => track.stop());
    voiceStream = null;
  }

  voiceCommandButton.disabled = false;
  voiceCommandButton.textContent = "Start SEE4ME (Voice)";
  voiceStatus.textContent = getVoiceMessages().voiceModeDisabled;
}

function startVoiceRecording(stream) {
  if (!voiceModeEnabled || voiceStream !== stream || isSpeaking || voiceCommandProcessing) return;
  if (mediaRecorder?.state === "recording") return;

  try {
    const mimeType = chooseRecordingMimeType();
    const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
    const audioChunks = [];
    mediaRecorder = recorder;

    recorder.addEventListener("dataavailable", (event) => {
      if (event.data.size) audioChunks.push(event.data);
    });

    recorder.addEventListener("stop", async () => {
      if (voiceTimer) {
        window.clearTimeout(voiceTimer);
        voiceTimer = null;
      }
      if (mediaRecorder === recorder) mediaRecorder = null;

      if (!voiceModeEnabled || voiceStream !== stream) return;

      if (discardedRecorders.has(recorder)) {
        resumeVoiceRecording();
        return;
      }

      const audioBlob = new Blob(audioChunks, {
        type: recorder.mimeType || "audio/webm",
      });

      voiceCommandProcessing = true;
      try {
        await processVoiceCommand(audioBlob);
      } finally {
        voiceCommandProcessing = false;
        resumeVoiceRecording();
      }
    }, { once: true });

    recorder.start();
    voiceStatus.textContent = getVoiceMessages().listening;

    voiceTimer = window.setTimeout(() => {
      if (mediaRecorder === recorder) finishVoiceRecording(false);
    }, 7000);
  } catch (error) {
    console.error("Voice recording failed:", error);
    stopVoiceMode();
    voiceStatus.textContent =
      "Voice recording failed. Check the browser microphone permission.";
    void speak(voiceStatus.textContent);
  }
}

async function startVoiceCommand() {
  if (voiceModeEnabled) {
    stopVoiceMode();
    return;
  }
  if (isStartingVoiceCommand) return;

  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.MediaRecorder) {
    voiceStatus.textContent =
      "Voice recording requires HTTPS or localhost and a supported browser.";
    return;
  }

  isStartingVoiceCommand = true;
  voiceCommandButton.disabled = true;
  voiceStatus.textContent = "Requesting microphone permission...";

  try {
    voiceStream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
        channelCount: 1,
      },
    });

    voiceModeEnabled = true;
    voiceCommandButton.setAttribute("aria-pressed", "true");
    voiceCommandButton.textContent = "Stop SEE4ME";
    voiceStatus.textContent =
      `Voice mode enabled. Speak in ${LANGUAGE_LABELS[detectedLanguage]}. Nigerian-language recognition is experimental and should be tested with fluent speakers.`;
    voiceCommandButton.disabled = false;

    await speak("Ready to serve.", detectedLanguage);
    resumeVoiceRecording();
  } catch (error) {
    console.error("Microphone access failed:", error);
    if (voiceStream) {
      voiceStream.getTracks().forEach((track) => track.stop());
      voiceStream = null;
    }
    voiceStatus.textContent =
      "Unable to access the microphone. Check the browser permission.";
    voiceCommandButton.disabled = false;
    await speak(voiceStatus.textContent);
  } finally {
    isStartingVoiceCommand = false;
  }
}

function speakWelcome() {
  void speak(getVoiceMessages().welcome);
}

// Button event listeners.
document.getElementById("startCameraButton").addEventListener("click", startCamera);
document.getElementById("captureImageButton").addEventListener("click", captureImage);
document.getElementById("describeSceneButton").addEventListener("click", describeScene);
document.getElementById("speakWelcomeButton").addEventListener("click", speakWelcome);
voiceCommandButton.addEventListener("click", startVoiceCommand);
nairaRecognitionButton.addEventListener("click", () => void startNairaDetection());
stopNairaRecognitionButton.addEventListener("click", () => void stopNairaDetection(true));

// The microphone is never activated automatically. The user must press Start SEE4ME (Voice).
