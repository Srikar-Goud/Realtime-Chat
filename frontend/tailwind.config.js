/** @type {import('tailwindcss').Config} */

import daisyui from "daisyui";
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {},
  },
  plugins: [daisyui],
  daisyui: {
    themes: [
      { emerald: {"primary":"#27d7ad","primary-content":"#042b25","secondary":"#45bcb0","secondary-content":"#052d2e","accent":"#84eac9","accent-content":"#07362b","neutral":"#153c3e","neutral-content":"#e8f9f5","base-100":"#092b30","base-200":"#061e25","base-300":"#143e43","base-content":"#e7f8f5","info":"#64c5ff","success":"#39d98a","warning":"#fbbf60","error":"#fb7185","color-scheme":"dark"} },
      { ocean: {"primary":"#38bdf8","primary-content":"#06283e","secondary":"#60a5fa","secondary-content":"#061f44","accent":"#86ddff","accent-content":"#082f49","neutral":"#153b5c","neutral-content":"#e8f7ff","base-100":"#09263d","base-200":"#051827","base-300":"#153b55","base-content":"#e7f5ff","info":"#7dd3fc","success":"#4ade80","warning":"#fbbf60","error":"#fb7185","color-scheme":"dark"} },
      { midnight: {"primary":"#a78bfa","primary-content":"#20103f","secondary":"#818cf8","secondary-content":"#1e1b4b","accent":"#d2bdff","accent-content":"#29154f","neutral":"#28213e","neutral-content":"#f1eaff","base-100":"#19172d","base-200":"#100e20","base-300":"#302849","base-content":"#f1ecff","info":"#7dd3fc","success":"#4ade80","warning":"#fbbf60","error":"#fb7185","color-scheme":"dark"} },
      "light","dark","cupcake","bumblebee","corporate","synthwave","retro","cyberpunk","valentine","halloween","garden","forest","aqua","lofi","pastel","fantasy","wireframe","black","luxury","dracula","cmyk","autumn","business","acid","lemonade","night","coffee","winter","dim","nord","sunset"
    ]
  }
}