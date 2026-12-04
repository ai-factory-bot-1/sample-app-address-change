/* eslint-disable -- generated code */
const lum = (c) => {
  const m = String(c).match(/[\d.]+/g);
  if (!m) return null;
  const [r, g, b] = m.slice(0, 3).map(Number);
  const a = m.length > 3 ? Number(m[3]) : 1;
  return { l: (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255, a };
};
export default [
  {
    patterns: ['There are applications awaiting review and opened applications'],
    run: async (ctx) => {
      const res = await ctx.page.request.get(ctx.baseUrl + '/api/applications');
      ctx.assert(res.ok(), 'applications API failed: ' + res.status());
    },
  },
  {
    patterns: ['An Advisor opens the Account opening page'],
    run: async (ctx) => {
      await ctx.page.goto(ctx.baseUrl + '/applications');
      await ctx.page.waitForLoadState('networkidle');
    },
  },
  {
    patterns: ['The page is displayed with a dark theme'],
    run: async (ctx) => {
      const bg = await ctx.page.evaluate(() => getComputedStyle(document.body).backgroundColor);
      const fg = await ctx.page.evaluate(() => getComputedStyle(document.body).color);
      const b = lum(bg),
        f = lum(fg);
      ctx.assert(b && b.l < 0.25, 'Body background is not dark: ' + bg);
      ctx.assert(f && f.l > 0.5, 'Body text is not light: ' + fg);
    },
  },
  {
    patterns: [
      'The background, text, search field, buttons, summary, application list and other visible elements are styled consistently with the dark theme',
    ],
    run: async (ctx) => {
      const bad = await ctx.page.evaluate(() => {
        const L = (c) => {
          const m = c.match(/[\d.]+/g).map(Number);
          return {
            l: (0.2126 * m[0] + 0.7152 * m[1] + 0.0722 * m[2]) / 255,
            a: m.length > 3 ? m[3] : 1,
          };
        };
        const out = [];
        const sel =
          'main, header, nav, input, select, textarea, button, table, tr, li, article, section, [class*=summary], [class*=card], [class*=list], [class*=search]';
        for (const el of document.querySelectorAll(sel)) {
          const r = el.getBoundingClientRect();
          if (!r.width || !r.height) continue;
          const s = getComputedStyle(el);
          const bg = L(s.backgroundColor);
          if (bg.a > 0.5 && bg.l > 0.5)
            out.push(el.tagName + '.' + el.className + ' light background ' + s.backgroundColor);
          const fg = L(s.color);
          if (el.textContent.trim() && fg.l < 0.35 && bg.a < 0.5)
            out.push(el.tagName + '.' + el.className + ' dark text ' + s.color);
        }
        return out.slice(0, 10);
      });
      ctx.assert(bad.length === 0, 'Elements not styled for dark theme: ' + bad.join('; '));
    },
  },
];
