// /home/bilal-tariq/00--TALEEM/taleem/src/lib/taleem-player/themes/index.js

export { default as defaultTheme } from "./defaultTheme.js";
export { default as blueTheme } from "./blueTheme.js";
export { default as brownTheme } from "./brownTheme.js";

import defaultTheme from "./defaultTheme.js";
import blueTheme from "./blueTheme.js";
import brownTheme from "./brownTheme.js";

export const themes = [
    { slug: "default", label: "Default", theme: defaultTheme },
    { slug: "blue", label: "Blue", theme: blueTheme },
    { slug: "brown", label: "Brown", theme: brownTheme }
];