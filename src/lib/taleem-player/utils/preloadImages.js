
const SVG_TYPE = "image/svg+xml";

function isSvg(url) {
  return url.split(/[?#]/)[0].toLowerCase().endsWith(".svg");
}

async function fetchImage(url, signal) {
  const response = await fetch(url, { signal });
  if (!response.ok) {
    throw new Error(`Image download failed (${response.status}): ${url}`);
  }

  let blob = await response.blob();

  if (isSvg(url) && blob.type !== SVG_TYPE) {
    blob = new Blob([blob], { type: SVG_TYPE });
  }

  return URL.createObjectURL(blob);
}

export function revokeImageMap(map) {
  for (const url of map.values()) {
    URL.revokeObjectURL(url);
  }
  map.clear();
}

export async function preloadImages(urls, {
  signal,
  strict = false,
  onProgress
} = {}) {
  const uniqueUrls = [...new Set(urls.filter(url =>
    typeof url === "string" &&
    url.length > 0 &&
    !url.startsWith("data:") &&
    !url.startsWith("blob:")
  ))];

  const imageMap = new Map();
  const total = uniqueUrls.length;
  let done = 0;

  onProgress?.(0, total);

  const results = await Promise.allSettled(
    uniqueUrls.map(async url => {
      try {
        imageMap.set(url, await fetchImage(url, signal));
      } finally {
        done++;
        onProgress?.(done, total);
      }
    })
  );

  const failed = uniqueUrls.filter(
    (_, index) => results[index].status === "rejected"
  );

  if (signal?.aborted) {
    revokeImageMap(imageMap);
    throw signal.reason ?? new DOMException("Aborted", "AbortError");
  }

  if (failed.length && strict) {
    revokeImageMap(imageMap);
    throw new Error(`Missing images:\n${failed.join("\n")}`);
  }

  for (const url of failed) {
    console.warn(`[player] image not preloaded: ${url}`);
  }

  return imageMap;
}
