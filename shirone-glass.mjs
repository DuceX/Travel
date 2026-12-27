const labels = {"en":["Frosted glass","Blur","Transparency"],"es":["Vidrio esmerilado","Desenfoque","Transparencia"],"id":["Kaca buram","Intensitas buram","Transparansi"],"ja":["すりガラス","ぼかしの強さ","透明度"],"ko":["반투명 유리","흐림 강도","투명도"],"th":["กระจกฝ้า","ความเบลอ","ความโปร่งใส"],"tr":["Buzlu cam","Bulanıklık","Şeffaflık"],"vi":["Kính mờ","Độ mờ","Độ trong suốt"],"zh_CN":["毛玻璃","模糊强度","透明度"],"zh_TW":["毛玻璃","模糊強度","透明度"]};
const assets = {"controls.html":"<div class=\"ds-seg glass-settings\">\n    <div class=\"ds-seg--row\" style=\"display:flex\">\n        <div class=\"ds-field\">\n            <span class=\"ds-field-icon\" aria-hidden=\"true\"><Icon icon=\"material-symbols:invert-colors\" /></span>\n            <span>{i18n(I18nKey.glassEffect)}</span>\n        </div>\n        <Switch bind:checked={glass.enabled} label={i18n(I18nKey.glassEffect)} icons />\n    </div>\n    {#if glass.enabled}\n        <div class=\"ds-field\"><span>{i18n(I18nKey.glassBlur)}</span><span class=\"ds-field-value\">{glass.blur}px</span></div>\n        <Slider bind:value={glass.blur} min={8} max={20} step={1} onReset={() => (glass.blur = glassDefaults.blur)} label={i18n(I18nKey.glassBlur)} />\n        <div class=\"ds-field\"><span>{i18n(I18nKey.glassTransparency)}</span><span class=\"ds-field-value\">{glass.transparency}%</span></div>\n        <Slider bind:value={glass.transparency} min={5} max={80} step={1} onReset={() => (glass.transparency = glassDefaults.transparency)} label={i18n(I18nKey.glassTransparency)} />\n    {/if}\n</div>\n","settings.txt":"const glassDefaults = window.shironeGlass.defaults;\nlet glass = $state({ ...window.shironeGlass.current });\nconst glassDirty = $derived(glass.enabled !== glassDefaults.enabled || glass.blur !== glassDefaults.blur || glass.transparency !== glassDefaults.transparency);\n$effect(() => window.shironeGlass.update({ ...glass }));\n","preferences.js":"(() => {\n const key = ['shirone', 'glass', 'v1'].join('.');\n const defaults = { enabled: true, blur: 16, transparency: 48 };\n const current = { ...defaults };\n try {\n  const saved = JSON.parse(localStorage.getItem(key));\n  if (typeof saved?.enabled === 'boolean') current.enabled = saved.enabled;\n  if (Number.isInteger(saved?.blur) && saved.blur >= 8 && saved.blur <= 20) current.blur = saved.blur;\n  if (Number.isInteger(saved?.transparency) && saved.transparency >= 5 && saved.transparency <= 80) current.transparency = saved.transparency;\n } catch { /* Storage may be unavailable. */ }\n function apply() {\n  const root = document.documentElement;\n  root.toggleAttribute('data-shirone-glass', current.enabled);\n  root.style.setProperty('--glass-blur', current.blur + 'px');\n  root.style.setProperty('--glass-fill', 100 - current.transparency + '%');\n }\n apply();\n window.shironeGlass = { defaults, current, update(settings) {\n  Object.assign(current, settings);\n  apply();\n  try { localStorage.setItem(key, JSON.stringify(current)); } catch { /* Session-only preference. */ }\n } };\n})();\n","glass.css":"@supports ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {\n @media screen and (forced-colors: none) and (prefers-reduced-transparency: no-preference) {\n  html[data-shirone-glass] {\n   --glass-light: var(--surface-bright);\n   --glass-rim: 55%;\n  }\n  html.dark[data-shirone-glass] {\n   --glass-light: var(--inverse-surface);\n   --glass-rim: 15%;\n  }\n  html[data-shirone-glass] body :is(.m3-card, .m3-blog-postcard, .m3-blog-archive__group, .album-card, .collection-card, .anime-card, .friend-card, .moment-card, .skill-card, .compass-tile__link, .timeline-card__body) {\n   background-color: color-mix(in srgb, var(--card-bg) var(--glass-fill), transparent);\n   background-image: linear-gradient(148deg, color-mix(in srgb, var(--glass-light) 13%, transparent), transparent 52%);\n   -webkit-backdrop-filter: blur(var(--glass-blur)) saturate(.84);\n   backdrop-filter: blur(var(--glass-blur)) saturate(.84);\n   box-shadow: inset 0 1px 0 color-mix(in srgb, var(--glass-light) var(--glass-rim), transparent), inset 0 -1px 0 color-mix(in srgb, var(--outline-variant) 30%, transparent), var(--m3e-elevation-1);\n  }\n }\n}\n.glass-settings:only-child { border-radius: var(--shape-corner-l); }\n"};
const read = name => assets[name];
const keys = ['glassEffect', 'glassBlur', 'glassTransparency'];

function after(source, anchor, extra) {
 const match = source.match(anchor);
 if (!match) throw new Error('Shirone glass could not locate ' + anchor);
 const end = match.index + match[0].length;
 return source.slice(0, end) + '\n' + extra + source.slice(end);
}

function settings(source) {
 let code = after(source, /let motionReduced = \$state\(false\);/, read('settings.txt'));
 code = after(code, /function confirmReset\(\)\s*\{/, 'glass = { ...glassDefaults };');
 code = after(code, /const isDirty = \$derived\(/, 'glassDirty ||');
 code = code.replace('Boolean(displayConfig.layoutMode || displayConfig.reduceMotion)', 'true').replace('{#if displayConfig.layoutMode || displayConfig.reduceMotion}', '{#if tab.value === "layout"}');
 return after(code, /\{#if displayConfig\.reduceMotion\}[\s\S]*?\{\/if\}/, read('controls.html'));
}

export default function glass({ enable = true } = {}) {
 return {
  name: 'shirone-glass',
  hooks: {
   'astro:config:setup'({ injectScript, updateConfig }) {
    if (!enable) return;
    injectScript('head-inline', read('preferences.js'));
    updateConfig({ vite: { plugins: [{
     name: 'shirone-glass-surfaces',
     enforce: 'pre',
     transform(source, id) {
      if (id.endsWith('/layouts/Layout.astro')) return after(source, /<head>/, '<style is:inline>' + read('glass.css') + '</style>');
      if (id.endsWith('/organisms/DisplaySettings.svelte')) return settings(source);
      if (id.endsWith('/i18n/i18nKey.ts')) return after(source, /reduceMotion = "reduceMotion",/, keys.map(key => key + ' = "' + key + '",').join('\n'));
      const locale = id.match(/\/i18n\/languages\/(\w+)\.ts$/)?.[1];
      if (locale && Object.hasOwn(labels, locale)) return after(source, /\[Key\.reduceMotion\]:[^\n]+/, keys.map((key, i) => '[Key.' + key + ']: ' + JSON.stringify(labels[locale][i]) + ',').join('\n'));
     },
    }] } });
   },
  },
 };
}

import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const config = resolve('astro.config.mjs');
  if (pathToFileURL(resolve('shirone-glass.mjs')).href !== import.meta.url) {
    throw new Error('将 shirone-glass.mjs 放在站点根目录，并在该目录运行安装命令。');
  }
  const source = readFileSync(config, 'utf8');
  const current = /^import\s+(\w+)\s+from\s+(["'])(\.\/shirone-glass\.mjs|\.\/shirone\/glass\/index\.mjs)\2;?[ \t]*$/m;
  const existing = source.match(current);
  let next = source;
  if (existing && source.includes(existing[1] + '(')) {
    next = source.replace(current, existing[0].replace(existing[3], './shirone-glass.mjs'));
  } else {
    const list = /^(\s*integrations\s*:\s*\[)/gm;
    if (existing || [...source.matchAll(list)].length !== 1 || /\bshironeGlass\b/.test(source)) {
      throw new Error('请手动从 ./shirone-glass.mjs 导入默认导出 shironeGlass，并把 shironeGlass() 加入 integrations 数组首位。');
    }
    next = 'import shironeGlass from "./shirone-glass.mjs";\n' + source.replace(list, '$1shironeGlass(), ');
  }
  if (next !== source) writeFileSync(config, next);
  console.log('毛玻璃插件已接入。重新启动或构建站点即可使用。');
}
