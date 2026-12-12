
const storyInput = document.getElementById("storyInput");
const sceneBtn = document.getElementById("sceneBtn");
const videoBtn = document.getElementById("videoBtn");
const downloadBtn = document.getElementById("downloadBtn");
const sceneList = document.getElementById("sceneList");
const statusText = document.getElementById("status");
const canvas = document.getElementById("videoCanvas");

const ctx = canvas.getContext("2d");

let scenes = [];
let videoBlob = null;
let recorder = null;
let animationFrame = null;
let videoUrl = null;

function splitStory(story) {
  return story
    .replace(/\n+/g, " ")
    .match(/[^.!?]+[.!?]+|[^.!?]+$/g)
    ?.map(sentence => sentence.trim())
    .filter(sentence => sentence.length > 0) || [];
}

function generateScenes() {
  const story = storyInput.value.trim();

  if (story.length < 20) {
    statusText.textContent =
      "Please write a longer story first.";
    return;
  }

  const sentences = splitStory(story);

  scenes = [];

  for (let i = 0; i < sentences.length; i += 2) {
    scenes.push({
      title: "Scene " + (scenes.length + 1),
      text: sentences.slice(i, i + 2).join(" ")
    });
  }

  displayScenes();

  statusText.textContent =
    scenes.length + " scenes successfully created!";
}

function displayScenes() {
  sceneList.innerHTML = "";

  scenes.forEach(scene => {
    const card = document.createElement("div");
    card.className = "scene-card";

    const heading = document.createElement("h3");
    heading.textContent = "🎬 " + scene.title;

    const paragraph = document.createElement("p");
    paragraph.textContent = scene.text;

    card.appendChild(heading);
    card.appendChild(paragraph);

    sceneList.appendChild(card);
  });
}

function drawScene(scene, index, progress) {
  const width = canvas.width;
  const height = canvas.height;

  const gradient = ctx.createLinearGradient(
    0, 0, width, height
  );

  const palettes = [
    ["#10103b", "#562d88"],
    ["#171b3e", "#174d72"],
    ["#311438", "#853b64"],
    ["#102c36", "#345b79"]
  ];

  const colors = palettes[index % palettes.length];

  gradient.addColorStop(0, colors[0]);
  gradient.addColorStop(1, colors[1]);

  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);

  const glow = ctx.createRadialGradient(
    width * (0.5 + progress * 0.15),
    height * 0.4,
    10,
    width * 0.5,
    height * 0.5,
    width * 0.8
  );

  glow.addColorStop(0, "rgba(255,255,255,0.10)");
  glow.addColorStop(1, "rgba(0,0,0,0.25)");

  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  ctx.fillStyle = "rgba(255,255,255,0.75)";
  ctx.font = "bold 27px Arial";
  ctx.textAlign = "center";

  ctx.fillText(
    "AI STORY STUDIO",
    width / 2,
    110
  );

  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 48px Arial";

  ctx.fillText(
    scene.title,
    width / 2,
    250
  );

  ctx.font = "34px Arial";

  const words = scene.text.split(" ");
  const lines = [];
  let line = "";

  words.forEach(word => {
    const test = line ? line + " " + word : word;

    if (ctx.measureText(test).width > 1000) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  });

  if (line) lines.push(line);

  const lineHeight = 52;
  const startY =
    height / 2 + (lines.length * lineHeight) / 2;

  lines.forEach((text, i) => {
    ctx.fillText(
      text,
      width / 2,
      startY + i * lineHeight,
      1050
    );
  });

  ctx.font = "22px Arial";
  ctx.fillStyle = "rgba(255,255,255,0.7)";

  ctx.fillText(
    "Created with AI Story Studio",
    width / 2,
    height - 75
  );

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(
    0,
    height - 15,
    width * progress,
    15
  );
}

function wait(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function createVideo() {
  if (!scenes.length) {
    generateScenes();
  }

  if (!scenes.length) return;

  if (!canvas.captureStream || !window.MediaRecorder) {
    statusText.textContent =
      "Video recording is not supported by this browser. Try a supported browser.";
    return;
  }

  videoBtn.disabled = true;
  sceneBtn.disabled = true;
  downloadBtn.disabled = true;

  statusText.textContent = "Preparing your video...";

  if (videoUrl) {
    URL.revokeObjectURL(videoUrl);
    videoUrl = null;
  }

  videoBlob = null;

  const stream = canvas.captureStream(30);

  const mimeTypes = [
    "video/webm;codecs=vp9",
    "video/webm;codecs=vp8",
    "video/webm"
  ];

  const supportedType = mimeTypes.find(type =>
    MediaRecorder.isTypeSupported(type)
  );

  try {
    recorder = new MediaRecorder(
      stream,
      supportedType ? { mimeType: supportedType } : {}
    );
  } catch (error) {
    stream.getTracks().forEach(track => track.stop());
    statusText.textContent =
      "Could not start video recording.";
    videoBtn.disabled = false;
    sceneBtn.disabled = false;
    return;
  }

  const chunks = [];

  recorder.ondataavailable = event => {
    if (event.data.size > 0) {
      chunks.push(event.data);
    }
  };

  recorder.onstop = () => {
    videoBlob = new Blob(chunks, {
      type: recorder.mimeType || "video/webm"
    });

    videoUrl = URL.createObjectURL(videoBlob);

    downloadBtn.disabled = false;
    videoBtn.disabled = false;
    sceneBtn.disabled = false;

    stream.getTracks().forEach(track => track.stop());

    statusText.textContent =
      "🎉 Your story video is ready! Download it below.";
  };

  recorder.start();

  const duration = 4000;

  for (let i = 0; i < scenes.length; i++) {
    statusText.textContent =
      "Creating scene " + (i + 1) + " of " + scenes.length;

    const start = performance.now();

    await new Promise(resolve => {
      function animate(now) {
        const progress = Math.min(
          (now - start) / duration,
          1
        );

        drawScene(scenes[i], i, progress);

        if (progress < 1) {
          animationFrame = requestAnimationFrame(animate);
        } else {
          resolve();
        }
      }

      animationFrame = requestAnimationFrame(animate);
    });
  }

  drawScene(scenes[scenes.length - 1], scenes.length - 1, 1);

  await wait(300);

  if (recorder.state === "recording") {
    recorder.stop();
  }
}

function downloadVideo() {
  if (!videoUrl) return;

  const link = document.createElement("a");

  link.href = videoUrl;
  link.download = "AI-Story-Studio-Video.webm";

  document.body.appendChild(link);
  link.click();
  link.remove();
}

sceneBtn.addEventListener("click", generateScenes);
videoBtn.addEventListener("click", createVideo);
downloadBtn.addEventListener("click", downloadVideo);

// Initial studio screen
drawScene(
  {
    title: "YOUR STORY STARTS HERE",
    text: "Write your imagination. Create your movie."
  },
  0,
  0
);
