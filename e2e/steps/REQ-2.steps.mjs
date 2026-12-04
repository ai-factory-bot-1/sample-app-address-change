/* eslint-disable -- generated code */
const parse = (c) => {
  const m = /rgba?\(([^)]+)\)/.exec(c);
  if (!m) return null;
  const p = m[1]
    .split(/[ ,\/]+/)
    .filter(Boolean)
    .map(Number);
  return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 };
};
const lum = ({ r, g, b }) => {
  const f = (v) => ((v /= 255) <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
};
const probe = () => window.__p || null;

async function collect(ctx) {
  return await ctx.page.evaluate(() => {
    const bgOf = (el) => {
      for (let e = el; e; e = e.parentElement) {
        const c = getComputedStyle(e).backgroundColor;
        const m = /rgba?\(([^)]+)\)/.exec(c);
        if (m) {
          const p = m[1]
            .split(/[ ,\/]+/)
            .filter(Boolean)
            .map(Number);
          if (p.length < 4 || p[3] > 0.5) return c;
        }
      }
      return 'rgb(255, 255, 255)';
    };
    const out = [];
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    let n;
    while ((n = w.nextNode())) {
      if (!n.textContent.trim()) continue;
      const el = n.parentElement;
      const s = getComputedStyle(el);
      if (
        s.visibility === 'hidden' ||
        s.display === 'none' ||
        (!el.offsetParent && s.position !== 'fixed')
      )
        continue;
      out.push({ text: n.textContent.trim().slice(0, 40), color: s.color, bg: bgOf(el) });
    }
    return {
      body: bgOf(document.body),
      items: out,
    };
  });
}

async function checkDark(ctx) {
  const d = await collect(ctx);
  const b = parse(d.body);
  ctx.assert(b && lum(b) < 0.2, `Page background is not dark: ${d.body}`);
}

async function checkReadable(ctx) {
  const d = await collect(ctx);
  ctx.assert(d.items.length > 0, 'No text found on the page');
  for (const i of d.items) {
    const fg = parse(i.color);
    const bg = parse(i.bg);
    ctx.assert(fg && bg, `Unparsable colors for "${i.text}"`);
    ctx.assert(lum(bg) < 0.25, `Background behind "${i.text}" is not dark: ${i.bg}`);
    const l1 = Math.max(lum(fg), lum(bg)) + 0.05;
    const l2 = Math.min(lum(fg), lum(bg)) + 0.05;
    ctx.assert(l1 / l2 >= 4.5, `Low contrast for "${i.text}": ${i.color} on ${i.bg}`);
  }
}

export default [
  {
    patterns: ['a user opens the client list'],
    run: async (ctx) => {
      await ctx.page.goto(ctx.baseUrl + '/clients');
      await ctx.page.locator('.summary').first().waitFor();
    },
  },
  {
    patterns: ['a client exists'],
    run: async (ctx) => {
      const r = await ctx.page.request.get(ctx.baseUrl + '/api/clients');
      ctx.assert(r.ok(), `Client list API failed: ${r.status()}`);
    },
  },
  {
    patterns: [
      'the client list is displayed in a dark theme',
      'the client profile is displayed in a dark theme',
    ],
    run: async (ctx) => checkDark(ctx),
  },
  {
    patterns: [
      'the list and summary text is readable against the dark backgrounds',
      'the profile and address information is readable against the dark backgrounds',
    ],
    run: async (ctx) => checkReadable(ctx),
  },
];
