
import "./dist/taleem-player.js";

// Resolve deck asset paths.
function resolveContentAssets(obj) {
  if (Array.isArray(obj)) return obj.map(resolveContentAssets);

  if (obj && typeof obj === "object") {
    return Object.fromEntries(
      Object.entries(obj).map(([key, value]) => [key, resolveContentAssets(value)])
    );
  }

  if (typeof obj !== "string") return obj;
  if (/^(https?:|data:|blob:|\/)/i.test(obj)) return obj;

  const path = obj.replace(/^\.\/+/, "");

  if (/^(content\/|static\/)/.test(path)) return path;
  if (/^(images|audio)\//.test(path)) return `content/${path}`;

  if (/\.(webp|png|jpe?g|gif|svg)$/i.test(path))
    return `content/images/${path}`;

  if (/\.(mp3|opus|wav|ogg)$/i.test(path))
    return `content/audio/${path}`;

  return obj;
}

async function initPlayer() {
  // Load deck.
  const response = await fetch("./deck.json");
  if (!response.ok) throw new Error("Could not load deck.json");

  const deck = resolveContentAssets(await response.json());
  const slides = deck.slides;

  if (!slides?.length) throw new Error("Deck has no slides");

  const duration = Math.max(...slides.map(s => Number(s.end) || 0));

  // Create player.
  const player = document.createElement("taleem-player");
  player.deck = deck;
  player.currentTime = 0;
  player.width = 1280;
  player.height = 720;
  document.querySelector("#player").append(player);

  const seek = document.querySelector("#seek");
  const clock = document.querySelector("#clock");
  const slideNo = document.querySelector("#slideNo");

  seek.max = duration || 1;

  function getSlideIndex(time) {
    const index = slides.findIndex((s, i) =>
      time >= s.start &&
      (time < s.end || (i === slides.length - 1 && time <= s.end))
    );
    return index < 0 ? slides.length - 1 : index;
  }

  function jump(time) {
    time = Math.max(0, Math.min(duration, time));
    player.currentTime = time;
    seek.value = time;

    const index = getSlideIndex(time);
    slideNo.textContent = `Slide ${index + 1} / ${slides.length}`;
    clock.textContent = `${time.toFixed(1)} / ${duration.toFixed(1)} sec`;
  }

  seek.addEventListener("input", e => jump(Number(e.target.value)));

  document.querySelector("#prev").onclick = () => {
    const index = getSlideIndex(Number(seek.value));
    jump(slides[Math.max(0, index - 1)].start);
  };

  document.querySelector("#next").onclick = () => {
    const index = getSlideIndex(Number(seek.value));
    jump(slides[Math.min(slides.length - 1, index + 1)].start);
  };

  jump(0);
}

initPlayer().catch(error => {
  console.error("Taleem Player initialization failed:", error);
});
