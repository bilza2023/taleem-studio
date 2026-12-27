export class ReceiveMedia {
  constructor() {
    this.pending = null;
    this.requestCounter = 0;
    this.setMode = null;
    this.getDeck = null;
    this.updateDeck = null;
  }

  request(target) {
    this.pending = {
      requestId: ++this.requestCounter,
      targetType: target.targetType,
      meta: { ...target.meta }
    };
    this.setMode?.("media");
    return this.pending.requestId;
  }

receive(response) {
  // console.log("3. RECEIVEMEDIA RESPONSE:", response);

  if (!this.pending || response?.requestId !== this.pending.requestId) {
    console.warn("ReceiveMedia: request ID mismatch.");
    return false;
  }

  const { targetType, meta } = this.pending;
  const asset = response.asset;

  if (!asset?.slug) return false;

  const deck = this.getDeck?.();
  if (!deck) return false;

  // BACKGROUND TARGET
  if (targetType === "background") {
    const { property } = meta;
    if (property !== "backgroundImage") return false;

    this.updateDeck?.({
      ...deck,
      background: {
        ...(deck.background ?? {}),
        [property]: asset.slug
      }
    });

    this.pending = null;
    this.setMode?.("edit");
    // console.log("4. BACKGROUND ASSIGNMENT SUCCESS:", asset.slug);
    return true;
  }

  // SLIDE TARGET
  if (targetType !== "slide") {
    // console.warn("ReceiveMedia: unsupported target type:", targetType);
    return false;
  }

  if (!deck.slides) return false;

  const { slideIndex, slideType, itemIndex, spItemIndex } = meta;
  if (!Number.isInteger(slideIndex) || !Number.isInteger(itemIndex)) return false;

  const slides = [...deck.slides];
  const slide = slides[slideIndex];
  if (!slide?.data?.[itemIndex]) return false;

  const data = [...slide.data];
  const item = data[itemIndex];

  switch (slideType) {
    case "imageSlide":
    case "imageWithText":
    case "imageAndBullets":
    case "narrationSlide":
      data[itemIndex] = { ...item, content: asset.slug };
      break;

    case "imageGrid": {
      const content = typeof item.content === "string"
        ? { image: item.content, caption: "" }
        : (item.content ?? { image: "", caption: "" });
      data[itemIndex] = { ...item, content: { ...content, image: asset.slug } };
      break;
    }

    case "eq": {
      if (!Number.isInteger(spItemIndex)) return false;
      const spItems = [...(item.spItems ?? [])];
      if (!spItems[spItemIndex]) return false;
      spItems[spItemIndex] = { ...spItems[spItemIndex], content: asset.slug };
      data[itemIndex] = { ...item, spItems };
      break;
    }

    default:
      // console.warn("ReceiveMedia: unsupported slide type:", slideType);
      return false;
  }

  slides[slideIndex] = { ...slide, data };
  this.updateDeck?.({ ...deck, slides });

  this.pending = null;
  this.setMode?.("edit");
  // console.log("4. MEDIA ASSIGNMENT SUCCESS:", asset.slug);
  return true;
}
  cancel() {
    this.pending = null;
    this.setMode?.("edit");
  }

  get requestId() {
    return this.pending?.requestId ?? null;
  }
}