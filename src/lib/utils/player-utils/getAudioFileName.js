///home/bilal-tariq/00--TALEEM/taleem/src/lib/utils/player-utils/getAudioFileName.js


export async function getAudioFileName(deck, slug, audioBase) {
  if (slug) {
    const fileName = `${slug}.opus`;
    try {
      const response = await fetch(`${audioBase}${fileName}`, { method: "HEAD" });
      if (response.ok) return fileName;
    } catch (error) {
      console.warn("Could not check lesson audio:", error);
    }
  }
  return deck.audio || null;
}
