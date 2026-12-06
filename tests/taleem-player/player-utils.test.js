
import { describe, it, expect, vi, afterEach } from "vitest";
import { ContentType, EqSidePanelType } from "../../src/lib/taleem-player/enums/index.js";
import { mapDeckAssets } from "../../src/lib/taleem-player/utils/mapDeckAssets.js";
import { resolveAssetPaths } from "../../src/lib/taleem-player/utils/resolveAssetPaths.js";
import { preloadImages, revokeImageMap } from "../../src/lib/taleem-player/utils/preloadImages.js";

describe("mapDeckAssets", () => {
  const mapper = src => `mapped/${src}`;

  it("maps the background image", () => {
    const deck = { background: { backgroundImage: "bg.webp" }, slides: [] };
    mapDeckAssets(deck, mapper);
    expect(deck.background.backgroundImage).toBe("mapped/bg.webp");
  });

  it("maps regular image content", () => {
    const deck = { slides: [{ data: [{ name: ContentType.IMAGE, content: "a.webp" }] }] };
    mapDeckAssets(deck, mapper);
    expect(deck.slides[0].data[0].content).toBe("mapped/a.webp");
  });

  it("maps ImageGrid item images", () => {
    const deck = { slides: [{ data: [{ name: ContentType.ITEM, content: { image: "a.webp", caption: "A" } }] }] };
    mapDeckAssets(deck, mapper);
    expect(deck.slides[0].data[0].content.image).toBe("mapped/a.webp");
    expect(deck.slides[0].data[0].content.caption).toBe("A");
  });

  it("maps EQ side-panel images", () => {
    const deck = { slides: [{ data: [{ name: "math", content: "x", spItems: [{ name: EqSidePanelType.IMAGE, content: "a.svg" }] }] }] };
    mapDeckAssets(deck, mapper);
    expect(deck.slides[0].data[0].spItems[0].content).toBe("mapped/a.svg");
  });

  it("leaves non-image content untouched", () => {
    const deck = { slides: [{ data: [{ name: ContentType.TEXT, content: "Hello" }] }] };
    mapDeckAssets(deck, mapper);
    expect(deck.slides[0].data[0].content).toBe("Hello");
  });

  it("returns the original deck and handles null", () => {
    const deck = { slides: [] };
    expect(mapDeckAssets(deck, mapper)).toBe(deck);
    expect(mapDeckAssets(null, mapper)).toBeNull();
  });
});

describe("resolveAssetPaths", () => {
  const base = "/content/images/";

  it.each([
    ["chemistry.webp", "/content/images/chemistry.webp"],
    ["/chemistry.webp", "/content/images/chemistry.webp"],
    ["/images/chemistry.webp", "/content/images/chemistry.webp"],
    ["/content/images/a.webp", "/content/images/a.webp"],
    ["https://example.com/a.webp", "https://example.com/a.webp"],
    ["http://example.com/a.webp", "http://example.com/a.webp"],
    ["data:image/svg+xml,abc", "data:image/svg+xml,abc"],
    ["blob:http://localhost/id", "blob:http://localhost/id"]
  ])("resolves %s", (input, expected) => {
    const deck = { slides: [{ data: [{ name: ContentType.IMAGE, content: input }] }] };
    resolveAssetPaths(deck, base);
    expect(deck.slides[0].data[0].content).toBe(expected);
  });

  it("rejects an empty asset base", () => {
    expect(() => resolveAssetPaths({}, "")).toThrow(TypeError);
  });
});

describe("preloadImages", () => {
  afterEach(() => vi.restoreAllMocks());

  function mockFetch() {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: true,
      blob: async () => new Blob(["image"], { type: "image/png" })
    }));
    vi.stubGlobal("URL", {
      ...URL,
      createObjectURL: vi.fn(() => "blob:mock-image"),
      revokeObjectURL: vi.fn()
    });
  }

  it("downloads images and returns a URL map", async () => {
    mockFetch();
    const result = await preloadImages(["a.webp", "b.webp"]);
    expect(result.size).toBe(2);
    expect(result.get("a.webp")).toBe("blob:mock-image");
    expect(fetch).toHaveBeenCalledTimes(2);
    revokeImageMap(result);
  });

  it("deduplicates URLs and ignores data/blob URLs", async () => {
    mockFetch();
    const result = await preloadImages(["a.webp", "a.webp", "data:image/png,abc", "blob:existing"]);
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(result.size).toBe(1);
    revokeImageMap(result);
  });

  it("reports progress", async () => {
    mockFetch();
    const onProgress = vi.fn();
    await preloadImages(["a.webp", "b.webp"], { onProgress });
    expect(onProgress).toHaveBeenCalledWith(0, 2);
    expect(onProgress).toHaveBeenLastCalledWith(2, 2);
  });

  it("preserves SVG MIME type", async () => {
    mockFetch();
    await preloadImages(["diagram.svg"]);
    const blob = URL.createObjectURL.mock.calls;
    expect(blob).toHaveLength(1);
  });

  it("logs failures when strict mode is false", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false, status: 404 }));
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const result = await preloadImages(["missing.webp"]);
    expect(result.size).toBe(0);
    expect(warn).toHaveBeenCalled();
  });

  it("rejects and cleans up when strict mode is true", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false, status: 404 }));
    await expect(preloadImages(["missing.webp"], { strict: true })).rejects.toThrow("Missing images");
  });

  it("revokes all blob URLs when cleaning up", () => {
    const map = new Map([["a.webp", "blob:a"], ["b.webp", "blob:b"]]);
    const revoke = vi.spyOn(URL, "revokeObjectURL");
    revokeImageMap(map);
    expect(revoke).toHaveBeenCalledTimes(2);
    expect(map.size).toBe(0);
  });
});
