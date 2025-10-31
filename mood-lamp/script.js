const speedInput = document.getElementById("speed");
const micButton = document.getElementById("micToggle");
const modeText = document.getElementById("modeText");

let speed = speedInput.value;
let hue = 0;
let micEnabled = false;
let analyser, dataArray;

// Handle speed control
speedInput.addEventListener("input", (e) => {
  speed = e.target.value;
});

// Handle mic toggle
micButton.addEventListener("click", async () => {
  micEnabled = !micEnabled;
  micButton.textContent = micEnabled ? "🎤 Mic: On" : "🎤 Mic: Off";
  modeText.textContent = micEnabled
    ? "Mode: Audio Reactive"
    : "Mode: Time-based";
  if (micEnabled) {
    await startMic();
  }
});

// Mouse interaction for hue shift
window.addEventListener("mousemove", (e) => {
  const hueShift = (e.clientX / window.innerWidth) * 360;
  hue = hueShift;
});

// Main animation loop
function animate() {
  if (!micEnabled) {
    hue = (Date.now() / speed) % 360;
    document.body.style.backgroundColor = `hsl(${hue}, 70%, 55%)`;
  } else if (analyser && dataArray) {
    analyser.getByteFrequencyData(dataArray);
    const avg = dataArray.reduce((a, b) => a + b) / dataArray.length;
    const brightness = 30 + (avg / 255) * 70;
    document.body.style.backgroundColor = `hsl(${hue}, 70%, ${brightness}%)`;
    hue = (hue + 0.5) % 360;
  }
  requestAnimationFrame(animate);
}

// Setup mic reactivity
async function startMic() {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: true,
    });
    const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    analyser = audioCtx.createAnalyser();
    const source = audioCtx.createMediaStreamSource(stream);
    source.connect(analyser);
    dataArray = new Uint8Array(analyser.frequencyBinCount);
  } catch (err) {
    alert("Microphone access denied or unavailable.");
    micEnabled = false;
    micButton.textContent = "🎤 Mic: Off";
  }
}

animate();
