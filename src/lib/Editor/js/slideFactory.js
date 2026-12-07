
import { SlideType, ContentType } from "$lib/taleem-player/enums";

const S = SlideType;
const C = ContentType;

const textItem = (name, content = "") => ({ name, content, showAt: 0 });

export const slideFactory = {
  [S.TitleAndText]: () => ({
    type: S.TitleAndText,
    data: [
      textItem(C.TITLE),
      textItem(C.TEXT)
    ]
  }),

  [S.BulletList]: () => ({
    type: S.BulletList,
    data: [
      textItem(C.HEADING),
      textItem(C.BULLET)
    ]
  }),

  [S.TwoColumnText]: () => ({
    type: S.TwoColumnText,
    data: [
      textItem(C.LEFT),
      textItem(C.RIGHT)
    ]
  }),

  [S.Quote]: () => ({
    type: S.Quote,
    data: [
      textItem(C.QUOTE),
      textItem(C.AUTHOR)
    ]
  }),

  [S.ImageSlide]: () => ({
    type: S.ImageSlide,
    data: [textItem(C.IMAGE)]
  }),

  [S.ImageWithText]: () => ({
    type: S.ImageWithText,
    data: [
      textItem(C.TITLE),
      textItem(C.IMAGE),
      textItem(C.CAPTION)
    ]
  }),

  [S.ImageAndBullets]: () => ({
    type: S.ImageAndBullets,
    data: [
      textItem(C.IMAGE),
      textItem(C.BULLET)
    ]
  }),

  [S.Table]: () => ({
    type: S.Table,
    data: [{
      name: C.TABLE,
      content: [
        ["Column A", "Column B"],
        ["", ""]
      ],
      showAt: 0
    }]
  }),

  [S.BarChart]: () => ({
    type: S.BarChart,
    data: [{
      name: C.CHART,
      content: [{ label: "A", value: 0 }],
      showAt: 0
    }]
  }),

  [S.ProgressBar]: () => ({
    type: S.ProgressBar,
    data: [{
      name: C.PROGRESS,
      content: { label: "Progress", value: 0 },
      showAt: 0
    }]
  }),

  [S.IconGrid]: () => ({
    type: S.IconGrid,
    columns: 2,
    data: [
      { name: C.ITEM, content: { icon: "🧠", text: "" }, showAt: 0 },
      { name: C.ITEM, content: { icon: "📘", text: "" }, showAt: 0 }
    ]
  }),

  [S.ImageGrid]: () => ({
    type: S.ImageGrid,
    columns: 2,
    data: [
      { name: C.ITEM, content: { image: "", caption: "" }, showAt: 0 },
      { name: C.ITEM, content: { image: "", caption: "" }, showAt: 0 }
    ]
  }),

  [S.Eq]: () => ({
    type: S.Eq,
    data: []
  }),

  [S.NarrationSlide]: () => ({
    type: S.NarrationSlide,
    data: [
      textItem(C.TITLE),
      textItem(C.PARA)
    ]
  })
};
