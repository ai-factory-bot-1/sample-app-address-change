/* eslint-disable -- generated code */

const ADVISOR = { name: 'Alex Morgan', role: 'ADVISOR' };

// Colours of the element: first opaque background at or above it, and its text colour.
const probe = (locator) =>
  locator.first().evaluate((el) => {
    const parse = (c) => {
      const m = c.match(/rgba?\(([^)]+)\)/) || c.match(/color\(srgb ([^)]+)\)/);
      if (!m) return null;
      const p = m[1]
        .split(/[ ,/]+/)
        .filter(Boolean)
        .map(Number);
      if (c.startsWith('color(')) return [p[0] * 255, p[1] * 255, p[2] * 255, p[3] ?? 1];
      return [p[0], p[1], p[2], p[3] ?? 1];
    };
    let bg = null;
    for (let n = el; n; n = n.parentElement) {
      const c = parse(getComputedStyle(n).backgroundColor);
      if (c && c[3] > 0.5) {
        bg = c;
        break;
      }
    }
    if (!bg) bg = [255, 255, 255, 1];
    const s = getComputedStyle(el);
    return { bg, fg: parse(s.color), shadow: s.boxShadow, outline: s.outlineStyle };
  });

const styleKey = (locator) =>
  locator.first().evaluate((x) => {
    const s = getComputedStyle(x);
    const svg = x.querySelector('svg');
    return [
      s.backgroundColor,
      s.color,
      s.borderTopColor,
      s.boxShadow,
      svg ? getComputedStyle(svg).color : '',
    ].join('|');
  });

const lum = ([r, g, b]) => {
  const f = (v) => {
    v /= 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
};
const contrast = (a, b) => {
  const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
};
const nums = (c) => c.match(/[\d.]+/g).map(Number);
const isOrange = (c) => c && c[0] > 150 && c[0] > c[1] && c[1] > c[2] && c[0] - c[2] > 80;

async function assertDark(ctx, locator, what) {
  await locator.first().waitFor({ state: 'visible' });
  const p = await probe(locator);
  ctx.assert(
    lum(p.bg) < 0.2,
    `${what} should be on a dark background but is rgb(${p.bg.slice(0, 3).map(Math.round)})`,
  );
  return p;
}
async function assertReadable(ctx, locator, what) {
  const p = await assertDark(ctx, locator, what);
  const ratio = contrast(p.fg, p.bg);
  ctx.assert(ratio >= 4.5, `${what} text contrast is ${ratio.toFixed(2)}, expected at least 4.5`);
  return p;
}

async function open(ctx, path) {
  await ctx.page.goto(ctx.baseUrl + path);
  await ctx.page.getByRole('navigation', { name: 'Main' }).waitFor();
}
async function makePending(ctx, clientId) {
  const res = await ctx.page.request.post(
    `${ctx.baseUrl}/api/clients/${clientId}/address-changes`,
    {
      data: {
        actor: ADVISOR,
        proposedAddress: {
          line1: '10 Broadway',
          city: 'New York',
          state: 'NY',
          postalCode: '10004',
        },
      },
    },
  );
  ctx.assert(res.ok(), `could not create an address change (${res.status()})`);
}
async function openPalette(ctx) {
  await open(ctx, '/clients');
  await ctx.page.getByRole('button', { name: /Search/ }).click();
  await ctx.page.getByRole('dialog', { name: 'Search' }).waitFor();
  await ctx.page.locator('.palette-item').first().waitFor();
}

async function paletteThen(ctx) {
  const dialog = ctx.page.getByRole('dialog', { name: 'Search' });
  await assertReadable(ctx, dialog, 'the search palette');
  const scrimBg = await ctx.page
    .locator('.scrim')
    .evaluate((e) => getComputedStyle(e).backgroundColor);
  const sc = nums(scrimBg);
  ctx.assert(
    sc.slice(0, 3).every((v) => v < 120) || (sc[3] ?? 1) < 1,
    `the dimmed area is not dark: ${scrimBg}`,
  );
  for (const group of ['Go to', 'Clients', 'Applications']) {
    await dialog.getByText(group, { exact: true }).first().waitFor({ state: 'visible' });
  }
  ctx.assert((await dialog.locator('.icon-tile').count()) > 0, 'palette shows no icons');
  ctx.assert((await dialog.locator('.code').count()) > 0, 'palette shows no codes');
  await dialog.getByText('to move').waitFor();
  await dialog.getByText('to open').waitFor();
  const sel = ctx.page.locator('[role="option"][aria-selected="true"]');
  ctx.assert((await sel.count()) === 1, 'exactly one row should be highlighted');
  const hi = await probe(sel);
  const other = await probe(ctx.page.locator('[role="option"][aria-selected="false"]'));
  ctx.assert(lum(hi.bg) < 0.25, 'the highlighted row is not dark');
  ctx.assert(
    JSON.stringify(hi.bg) !== JSON.stringify(other.bg),
    'the highlighted row looks the same as other rows',
  );
  ctx.assert(contrast(hi.fg, hi.bg) >= 4.5, 'the highlighted row is not readable');
}

export default [
  // ---- T01
  { patterns: ['a user opens the app on any page'], run: async (ctx) => open(ctx, '/clients') },
  {
    patterns: ['the page renders'],
    run: async (ctx) => {
      await ctx.page.locator('main h1').first().waitFor();
    },
  },
  {
    patterns: [
      'the page background, the top bar, the sidebar and the cards and content panels inside the page are shown on a dark background and are readable',
    ],
    run: async (ctx) => {
      await ctx.page.locator('.card').first().waitFor();
      await assertDark(ctx, ctx.page.locator('body'), 'the page background');
      await assertReadable(ctx, ctx.page.locator('main'), 'the content area');
      await assertReadable(ctx, ctx.page.locator('header.topbar'), 'the top bar');
      await assertReadable(ctx, ctx.page.getByRole('navigation', { name: 'Main' }), 'the sidebar');
      await assertReadable(ctx, ctx.page.locator('.card').first(), 'a card');
    },
  },

  // ---- T02
  {
    patterns: ['a user acting as Advisor opens the app'],
    run: async (ctx) => {
      await open(ctx, '/clients');
      await ctx.page.getByLabel('Acting as').selectOption({ label: 'Advisor' });
    },
  },
  {
    patterns: ['the top bar is shown'],
    run: async (ctx) => ctx.page.locator('header.topbar').waitFor(),
  },
  {
    patterns: [
      "the brand, search button, 'Acting as' role select and user chip stay in the same places with the same names and are clearly readable on the dark background",
    ],
    run: async (ctx) => {
      const bar = ctx.page.locator('header.topbar');
      await bar.getByText('synpulse').waitFor();
      await assertReadable(ctx, bar.getByText('Advisor Workstation'), 'the product name');
      await assertReadable(ctx, bar.getByRole('button', { name: /Search/ }), 'the search button');
      await assertReadable(ctx, bar.getByLabel('Acting as'), "the 'Acting as' select");
      await assertReadable(ctx, bar.locator('.user-chip'), 'the user chip');
      ctx.assert(
        (await bar.locator('.user-chip').innerText()).includes('Alex Morgan'),
        'user chip should name Alex Morgan',
      );
    },
  },
  {
    patterns: ['the Advisor role decides which actions are allowed for that user, as before'],
    run: async (ctx) => {
      await ctx.page.goto(ctx.baseUrl + '/applications/new');
      await ctx.page.getByRole('button', { name: 'Submit application' }).waitFor();
      await ctx.page.getByLabel('Acting as').selectOption({ label: 'Operations' });
      await ctx.page.getByText('Only an Advisor can start an application').waitFor();
      ctx.assert(
        (await ctx.page.getByRole('button', { name: 'Submit application' }).count()) === 0,
        'a non-Advisor should not get the application form',
      );
      await ctx.page.getByLabel('Acting as').selectOption({ label: 'Advisor' });
    },
  },

  // ---- T03 / T04
  { patterns: ['a user opens the app on a page'], run: async (ctx) => open(ctx, '/applications') },
  {
    patterns: ['the sidebar is shown'],
    run: async (ctx) => ctx.page.getByRole('navigation', { name: 'Main' }).waitFor(),
  },
  {
    patterns: ['the sidebar keeps the same items on a dark background and marks the current page'],
    run: async (ctx) => {
      const nav = ctx.page.getByRole('navigation', { name: 'Main' });
      await assertReadable(ctx, nav, 'the sidebar');
      const clients = nav.getByRole('link', { name: 'Clients' });
      await clients.waitFor();
      const cur = nav.getByRole('link', { name: 'Account opening' });
      await cur.waitFor();
      ctx.assert((await cur.getAttribute('aria-current')) === 'page', 'current page is not marked');
      ctx.assert(
        (await clients.getAttribute('aria-current')) === null,
        'only the current page should be marked',
      );
      ctx.assert(
        (await styleKey(cur)) !== (await styleKey(clients)),
        'current page looks the same as other items',
      );
    },
  },
  {
    patterns: ['a user opens the app on a smaller screen'],
    run: async (ctx) => {
      await ctx.page.setViewportSize({ width: 1000, height: 800 });
      await open(ctx, '/clients');
    },
  },
  {
    patterns: [
      'the sidebar is shown as a narrow icon rail on the dark background with the current page marked',
    ],
    run: async (ctx) => {
      const nav = ctx.page.getByRole('navigation', { name: 'Main' });
      await assertDark(ctx, nav, 'the sidebar');
      const box = await nav.boundingBox();
      ctx.assert(
        box && box.width < 120,
        `sidebar should be a narrow rail, is ${box?.width}px wide`,
      );
      const cur = nav.getByRole('link', { name: 'Clients' });
      ctx.assert((await cur.getAttribute('aria-current')) === 'page', 'current page is not marked');
      ctx.assert((await cur.locator('svg').count()) > 0, 'rail items should show icons');
      ctx.assert(
        !(await cur.locator('.nav-label').isVisible()),
        'labels should be hidden in the rail',
      );
      const other = nav.getByRole('link', { name: 'Account opening' });
      ctx.assert(
        (await styleKey(cur)) !== (await styleKey(other)),
        'current page looks like the others',
      );
    },
  },

  // ---- T05
  { patterns: ['a user opens any screen of the app'], run: async (ctx) => open(ctx, '/clients') },
  {
    patterns: ['the screen is shown'],
    run: async (ctx) => ctx.page.locator('main h1').first().waitFor(),
  },
  {
    patterns: [
      'text, lines and controls keep enough contrast to read comfortably on the dark background',
    ],
    run: async (ctx) => {
      const p = ctx.page;
      await p.getByRole('table').waitFor();
      await assertReadable(ctx, p.locator('main h1'), 'the heading');
      await assertReadable(ctx, p.locator('td .cell-title').first(), 'a table title');
      await assertReadable(ctx, p.locator('.cell-sub').first(), 'secondary text');
      await assertReadable(ctx, p.locator('main input').first(), 'the search input');
      await assertReadable(ctx, p.getByLabel('Acting as'), 'the role select');
      await assertReadable(ctx, p.locator('th').first(), 'a table header');
      const line = await p
        .locator('.table td')
        .first()
        .evaluate((e) => getComputedStyle(e).borderBottomColor);
      ctx.assert(line && line !== 'rgba(0, 0, 0, 0)', 'table lines should be visible');
    },
  },

  // ---- T06
  {
    patterns: ['a user is navigating the app with a keyboard'],
    run: async (ctx) => open(ctx, '/clients'),
  },
  {
    patterns: ['focus moves to a control'],
    run: async (ctx) => {
      await ctx.page.keyboard.press('Tab');
      await ctx.page.keyboard.press('Tab');
      await ctx.page.waitForFunction(
        () => document.activeElement && document.activeElement !== document.body,
      );
    },
  },
  {
    patterns: ['keyboard focus is clearly visible on the dark background'],
    run: async (ctx) => {
      const el = ctx.page.locator(':focus-visible').first();
      await el.waitFor();
      const p = await probe(el);
      ctx.assert(
        (p.shadow && p.shadow !== 'none') || (p.outline && p.outline !== 'none'),
        'the focused control has no visible focus ring',
      );
      const m = (p.shadow || '').match(/rgba?\([^)]+\)/);
      if (m) {
        const n = nums(m[0]);
        const alpha = n[3] ?? 1;
        const mix = n.slice(0, 3).map((v, i) => v * alpha + p.bg[i] * (1 - alpha));
        ctx.assert(
          contrast(mix, p.bg) >= 3,
          `focus ring contrast is only ${contrast(mix, p.bg).toFixed(2)}`,
        );
      }
    },
  },

  // ---- T07
  { patterns: ['clients are loaded'], run: async () => {} },
  {
    patterns: ['a user opens the client list'],
    run: async (ctx) => {
      await open(ctx, '/clients');
      await ctx.page.getByRole('table').waitFor();
    },
  },
  {
    patterns: [
      "the list is shown on the dark background with the same summary figures and notes, search and 'To approve' controls, filter counts, rows and table columns as before",
    ],
    run: async (ctx) => {
      const p = ctx.page;
      await assertReadable(ctx, p.locator('main'), 'the list');
      for (const t of ['Address changes to approve', 'No open changes', 'Nothing is waiting']) {
        await p.getByText(t, { exact: true }).first().waitFor();
      }
      await assertReadable(ctx, p.locator('.stat').first(), 'the summary');
      await assertReadable(ctx, p.getByLabel('Filter clients'), 'the search field');
      await p.getByText('To approve').first().waitFor();
      await p.getByText('4 clients').first().waitFor();
      for (const c of ['Client', 'Client ID', 'Account', 'Mailing address', 'Address change']) {
        await p.getByRole('columnheader', { name: c, exact: true }).waitFor();
      }
      ctx.assert((await p.locator('tbody tr').count()) === 4, 'expected 4 client rows');
      await assertReadable(ctx, p.locator('tbody tr').first(), 'a client row');
    },
  },

  // ---- T08
  {
    patterns: ['the client list is shown on the dark background'],
    run: async (ctx) => {
      await open(ctx, '/clients');
      await ctx.page.getByRole('table').waitFor();
      await assertDark(ctx, ctx.page.locator('tbody tr').first(), 'a client row');
    },
  },
  {
    patterns: ['a user hovers over or moves keyboard focus to a client row'],
    run: async (ctx) => {
      const rows = ctx.page.locator('tbody tr');
      ctx.before = await probe(rows.nth(1));
      await rows.nth(1).hover();
      ctx.hover = await probe(rows.nth(1));
      await ctx.page.locator('tbody tr a').nth(2).focus();
    },
  },
  {
    patterns: ['the row can be seen as hovered or keyboard-focused on the dark background'],
    run: async (ctx) => {
      ctx.assert(lum(ctx.hover.bg) < 0.25, 'the hovered row is not dark');
      ctx.assert(contrast(ctx.hover.fg, ctx.hover.bg) >= 4.5, 'the hovered row is not readable');
      ctx.assert(
        JSON.stringify(ctx.hover.bg) !== JSON.stringify(ctx.before.bg),
        'the hovered row looks the same as an unhovered row',
      );
    },
  },

  // ---- T09
  {
    patterns: ['a client has an address change waiting for approval'],
    run: async (ctx) => makePending(ctx, 'C-1001'),
  },
  {
    patterns: ["a user views that client's row in the client list"],
    run: async (ctx) => {
      await open(ctx, '/clients');
      await ctx.page.getByRole('table').waitFor();
    },
  },
  {
    patterns: ['the row that needs a person stays visibly marked on the dark background'],
    run: async (ctx) => {
      const row = ctx.page.locator('tbody tr', { hasText: 'Jordan Lee' });
      const plain = ctx.page.locator('tbody tr', { hasText: 'Daniel Kim' });
      ctx.assert(
        (await row.getAttribute('class')).includes('needs-person'),
        'the waiting row is not marked',
      );
      const a = await assertReadable(ctx, row, 'the waiting row');
      const b = await probe(plain);
      const mark = (loc) =>
        loc.evaluate((r) => {
          const s = getComputedStyle(r);
          const c = getComputedStyle(r.firstElementChild);
          return [
            s.boxShadow,
            s.backgroundColor,
            c.boxShadow,
            c.borderLeftWidth,
            c.borderLeftColor,
            c.backgroundColor,
          ].join('|');
        });
      ctx.assert(
        (await mark(row)) !== (await mark(plain)) || JSON.stringify(a.bg) !== JSON.stringify(b.bg),
        'the waiting row looks the same as other rows',
      );
      await row.getByText('Awaiting approval').waitFor();
    },
  },

  // ---- T10
  {
    patterns: ['a client or application is waiting for approval'],
    run: async (ctx) => {
      await makePending(ctx, 'C-1001');
      await open(ctx, '/clients');
      await ctx.page.getByRole('table').waitFor();
    },
  },
  {
    patterns: [
      'a user views the awaiting-approval status badge, the orange flag or the waiting-for-someone dot',
    ],
    run: async (ctx) => {
      await ctx.page.locator('.badge-flag').first().waitFor();
    },
  },
  {
    patterns: [
      'each stays easy to read and stands out on the dark background, and the waiting state is not shown by colour alone',
    ],
    run: async (ctx) => {
      const badge = ctx.page.locator('.badge-flag').first();
      await assertReadable(ctx, badge, 'the awaiting-approval badge');
      ctx.assert(
        (await badge.innerText()).trim() === 'Awaiting approval',
        'badge should carry the words "Awaiting approval"',
      );
      const dot = await badge.locator('.dot').evaluate((e) => getComputedStyle(e).backgroundColor);
      ctx.assert(isOrange(nums(dot)), `the waiting dot should be orange, is ${dot}`);
      const stat = ctx.page.locator('.stat.needs-person');
      await stat.waitFor();
      await assertReadable(ctx, stat, 'the "to approve" summary');
      ctx.assert(
        (await stat.innerText()).includes('Address changes to approve'),
        'summary should be labelled in words',
      );
    },
  },

  // ---- T11
  { patterns: ['a client is loaded'], run: async (ctx) => makePending(ctx, 'C-1001') },
  {
    patterns: ['a user opens the client profile page'],
    run: async (ctx) => {
      await open(ctx, '/clients/C-1001');
      await ctx.page.getByRole('region', { name: 'Mailing address', exact: true }).waitFor();
    },
  },
  {
    patterns: [
      'the page is shown on the dark background with the same profile header, mailing address card, waiting note, address change form and address change cards, including their steps, addresses, flagged tax documents and history',
    ],
    run: async (ctx) => {
      const p = ctx.page;
      await assertReadable(ctx, p.locator('main'), 'the profile page');
      await p.getByRole('heading', { name: 'Jordan Lee' }).waitFor();
      const addr = p.getByRole('region', { name: 'Mailing address', exact: true });
      await assertReadable(ctx, addr, 'the mailing address card');
      await addr.getByText('41 Nassau Street').waitFor();
      await assertReadable(ctx, addr.locator('.pending-note'), 'the waiting note');
      await assertReadable(
        ctx,
        p.getByRole('region', { name: 'Change mailing address' }),
        'the address change form',
      );
      const card = p.locator('[aria-label^="Address change AC-"]').first();
      await assertReadable(ctx, card, 'the address change card');
      await card.getByText('Principal approval').waitFor();
      await card.getByText('Was', { exact: true }).waitFor();
      await card.getByText('New', { exact: true }).waitFor();
      await card.getByText('Tax documents that may be affected').waitFor();
      await card.getByText('Address change requested').first().waitFor();
    },
  },

  // ---- T12
  { patterns: ['applications are loaded'], run: async () => {} },
  {
    patterns: ['a user opens the Account opening list'],
    run: async (ctx) => {
      await open(ctx, '/applications');
      await ctx.page.getByRole('table').waitFor();
    },
  },
  {
    patterns: [
      'the list is shown on the dark background with the same summary, toolbar, rows and status badges as before',
    ],
    run: async (ctx) => {
      const p = ctx.page;
      await assertReadable(ctx, p.locator('main'), 'the list');
      await assertReadable(ctx, p.locator('.stat').first(), 'the summary');
      await assertReadable(ctx, p.locator('main input').first(), 'the toolbar search');
      ctx.assert((await p.locator('tbody tr').count()) >= 1, 'expected application rows');
      await assertReadable(ctx, p.locator('tbody tr').first(), 'an application row');
      const badge = p.locator('.badge').first();
      await assertReadable(ctx, badge, 'a status badge');
      ctx.assert((await badge.innerText()).trim().length > 0, 'badge has no text');
    },
  },

  // ---- T13
  {
    patterns: ['an Advisor user opens the new account application form'],
    run: async (ctx) => {
      await open(ctx, '/applications/new');
      await ctx.page.getByLabel('Acting as').selectOption({ label: 'Advisor' });
      await ctx.page.getByRole('button', { name: 'Submit application' }).waitFor();
    },
  },
  {
    patterns: ['the Advisor user submits the form with a field error'],
    run: async (ctx) => {
      await ctx.page.getByRole('button', { name: 'Submit application' }).click();
      await ctx.page.locator('.has-error').first().waitFor();
    },
  },
  {
    patterns: [
      'the form is shown on the dark background with the same fields, labels, hints and selects, each error message is readable next to its field, and a field with an error is clearly distinct on the dark background',
    ],
    run: async (ctx) => {
      const p = ctx.page;
      await assertReadable(ctx, p.locator('main'), 'the form');
      await assertReadable(ctx, p.getByLabel('First name'), 'the first name field');
      await assertReadable(ctx, p.locator('main select').first(), 'a select');
      ctx.assert((await p.locator('main select').count()) >= 3, 'expected the account selects');
      const fields = p.locator('.has-error');
      const n = await fields.count();
      ctx.assert(n > 0, 'no field shows an error');
      for (let i = 0; i < n; i++) {
        const msg = fields.nth(i).locator('[id$="-error"], .error, .field-error').first();
        await assertReadable(ctx, msg, 'an error message');
        ctx.assert((await msg.innerText()).trim().length > 0, 'error message is empty');
      }
      const bad = p.locator('.has-error .input').first();
      const good = p.locator('.field:not(.has-error) .input').first();
      const key = (l) =>
        l.evaluate((x) => {
          const s = getComputedStyle(x);
          return [s.boxShadow, s.borderTopColor, s.backgroundColor].join('|');
        });
      ctx.assert(
        (await key(bad)) !== (await key(good)),
        'a field with an error looks the same as one without',
      );
    },
  },

  // ---- T14
  {
    patterns: ['an application is waiting for review'],
    run: async (ctx) => {
      const r = await ctx.page.request.get(ctx.baseUrl + '/api/applications');
      const { applications } = await r.json();
      const app = applications.find((a) => a.status === 'SUBMITTED');
      ctx.assert(app, 'no application is waiting for review');
      ctx.appId = app.id;
    },
  },
  {
    patterns: ['a user opens the application detail screen'],
    run: async (ctx) => {
      await open(ctx, `/applications/${ctx.appId}`);
      await ctx.page.getByText('Operations review').first().waitFor();
    },
  },
  {
    patterns: [
      'the screen is shown on the dark background with the same applicant and account details, steps, history and approval card, and the steps for submitted, waiting for review and opened stay distinct from each other',
    ],
    run: async (ctx) => {
      const p = ctx.page;
      await assertReadable(ctx, p.locator('main'), 'the screen');
      await p.getByText('Applicant', { exact: false }).first().waitFor();
      await p.getByText('Account', { exact: false }).first().waitFor();
      await p.getByText('History', { exact: false }).first().waitFor();
      const labels = ['Submitted', 'Operations review', 'Account open'];
      const look = [];
      for (const t of labels) {
        const item = p.getByText(t, { exact: true }).first();
        await item.waitFor();
        await assertReadable(ctx, item, `the step "${t}"`);
        // The step's wrapper: nearest ancestor that holds only this one label.
        const k = await item.evaluate((e) => {
          const out = [];
          for (let n = e, i = 0; n && i < 3; n = n.parentElement, i++) {
            const s = getComputedStyle(n);
            out.push([s.color, s.backgroundColor, s.borderTopColor, s.boxShadow].join('/'));
            const svg = n.querySelector('svg, .dot, .step-mark, .marker');
            if (svg) {
              const m = getComputedStyle(svg);
              out.push(
                [m.color, m.backgroundColor, m.borderTopColor, svg.outerHTML.length].join('/'),
              );
            }
          }
          return out.join(';');
        });
        look.push(k);
      }
      ctx.assert(new Set(look).size === 3, 'the three steps do not look distinct from each other');
      await assertReadable(ctx, p.locator('.card').last(), 'the last card');
    },
  },

  // ---- T15 / T16
  { patterns: ['the search palette is open with results'], run: async (ctx) => openPalette(ctx) },
  {
    patterns: ['a user moves the highlight with the keyboard'],
    run: async (ctx) => {
      await ctx.page.keyboard.press('ArrowDown');
      await ctx.page.keyboard.press('ArrowDown');
    },
  },
  {
    patterns: ['a user moves the pointer over a result row'],
    run: async (ctx) => {
      const row = ctx.page.getByRole('option').nth(3);
      const box = await row.boundingBox();
      await ctx.page.mouse.move(box.x + 5, box.y + 5);
      await ctx.page.mouse.move(box.x + 20, box.y + 8);
    },
  },
  {
    patterns: [
      'the palette and the dimmed area behind it are shown dark and readable with the same groups, rows, icons, codes and footer, and the highlighted row stands out on the dark background',
    ],
    run: async (ctx) => paletteThen(ctx),
  },

  // ---- T17 / T18
  {
    patterns: ['a confirmation toast or notice banner is shown'],
    run: async (ctx) => {
      await open(ctx, '/applications/new');
      await ctx.page.getByLabel('Acting as').selectOption({ label: 'Advisor' });
      await ctx.page.getByRole('button', { name: 'Submit application' }).click();
      await ctx.page.locator('.notice').first().waitFor();
    },
  },
  {
    patterns: ['a user views it'],
    run: async (ctx) => ctx.page.locator('.notice').first().waitFor(),
  },
  {
    patterns: ['the toast or notice banner is shown dark and readable on the dark background'],
    run: async (ctx) => {
      await assertReadable(ctx, ctx.page.locator('.notice').first(), 'the notice banner');
      await ctx.page.getByLabel('Acting as').selectOption({ label: 'Operations' });
      await ctx.page.goto(ctx.baseUrl + '/applications/APP-1');
      await ctx.page
        .getByRole('button', { name: /Approve/ })
        .first()
        .click();
      await ctx.page.locator('.toast').waitFor();
      await assertReadable(ctx, ctx.page.locator('.toast'), 'the toast');
    },
  },
  {
    patterns: ['a notice needs a person to act, and another notice is an error or a success'],
    run: async (ctx) => {
      await makePending(ctx, 'C-1001');
      await open(ctx, '/clients/C-1001');
      await ctx.page.locator('.pending-note').waitFor();
      ctx.waitingLook = await ctx.page.locator('.pending-note').evaluate((e) => {
        const s = getComputedStyle(e);
        const svg = e.querySelector('svg');
        return [
          s.backgroundColor,
          s.color,
          s.borderTopColor,
          s.boxShadow,
          svg ? getComputedStyle(svg).color : '',
        ];
      });
      ctx.waitingDot = await ctx.page
        .locator('.pending-note .dot')
        .evaluate((e) => getComputedStyle(e).backgroundColor);
      await open(ctx, '/clients/C-9999');
      await ctx.page.locator('.notice-error').waitFor();
    },
  },
  {
    patterns: ['a user views the notices'],
    run: async (ctx) => ctx.page.locator('.notice-error').waitFor(),
  },
  {
    patterns: [
      'a notice that needs a person to act stays orange, an error notice stays distinct from a success notice, and each keeps its meaning on the dark background',
    ],
    run: async (ctx) => {
      ctx.assert(
        isOrange(nums(ctx.waitingDot)),
        `the waiting marker should be orange, is ${ctx.waitingDot}`,
      );
      ctx.assert(
        ctx.waitingLook.some((c) =>
          [...c.matchAll(/rgba?\([^)]+\)/g)].some((m) => isOrange(nums(m[0]))),
        ),
        `the waiting notice should use orange (${ctx.waitingLook.join(' | ')})`,
      );
      const err = ctx.page.locator('.notice-error');
      await assertReadable(ctx, err, 'the error notice');
      const e = await styleKey(err);
      // A success notice appears after an address change in the same state is made effective.
      await open(ctx, '/clients/C-1002');
      await ctx.page.getByRole('region', { name: 'Change mailing address' }).waitFor();
      await ctx.page
        .getByLabel(/Street|Address line 1|Line 1/i)
        .first()
        .fill('2300 Ross Avenue');
      await ctx.page
        .getByRole('button', { name: /Submit|Request|Change/ })
        .last()
        .click();
      const ok = ctx.page.locator('.notice-success');
      await ok.waitFor();
      await assertReadable(ctx, ok, 'the success notice');
      ctx.assert((await styleKey(ok)) !== e, 'the error and success notices look the same');
    },
  },

  // ---- T19-T21
  {
    patterns: ['a client, account opening or search screen is loading'],
    run: async (ctx) => {
      await ctx.page.route('**/api/clients', () => {});
      await ctx.page.route('**/api/applications', () => {});
      await ctx.page.goto(ctx.baseUrl + '/clients');
    },
  },
  {
    patterns: ['the loading state is shown'],
    run: async (ctx) => ctx.page.getByRole('status', { name: 'Loading clients' }).waitFor(),
  },
  {
    patterns: ['the loading state is shown dark and keeps its current wording'],
    run: async (ctx) => {
      const s = ctx.page.getByRole('status', { name: 'Loading clients' });
      await assertDark(ctx, s, 'the loading state');
      await ctx.page.getByRole('link', { name: 'Account opening' }).click();
      await assertDark(
        ctx,
        ctx.page.getByRole('status', { name: /Loading/ }),
        'the applications loading state',
      );
      await ctx.page.getByRole('button', { name: /Search/ }).click();
      await ctx.page.getByText('Loading…').waitFor();
      await assertDark(
        ctx,
        ctx.page.getByRole('dialog', { name: 'Search' }),
        'the loading search palette',
      );
    },
  },
  {
    patterns: ['a client, account opening or search screen has no results to show'],
    run: async (ctx) => {
      await ctx.page.route('**/api/clients', (r) => r.fulfill({ json: { clients: [] } }));
      await ctx.page.route('**/api/applications', (r) => r.fulfill({ json: { applications: [] } }));
      await ctx.page.goto(ctx.baseUrl + '/clients');
    },
  },
  {
    patterns: ['the empty state is shown'],
    run: async (ctx) => ctx.page.locator('.empty').first().waitFor(),
  },
  {
    patterns: ['the empty state is shown dark and keeps its current wording'],
    run: async (ctx) => {
      const p = ctx.page;
      await assertReadable(ctx, p.locator('.empty').first(), 'the clients empty state');
      await p.getByText('No clients yet').waitFor();
      await p
        .getByText('A client shows up here once Operations approves their account application.')
        .waitFor();
      await p.getByRole('link', { name: 'Account opening' }).click();
      await p.locator('.empty').first().waitFor();
      await assertReadable(ctx, p.locator('.empty').first(), 'the applications empty state');
      await p.getByRole('button', { name: /Search/ }).click();
      await p.getByRole('combobox').fill('zzzzqq');
      await p.getByText('Nothing matches “zzzzqq”.').waitFor();
      await assertReadable(
        ctx,
        p.getByRole('dialog', { name: 'Search' }),
        'the search empty state',
      );
    },
  },
  {
    patterns: ['a client or application cannot be found'],
    run: async (ctx) => {
      ctx.missing = ['/clients/C-9999', '/applications/APP-9999'];
    },
  },
  {
    patterns: ['a user opens that page'],
    run: async (ctx) => {
      await open(ctx, ctx.missing[0]);
      await ctx.page.locator('.notice-error').waitFor();
    },
  },
  {
    patterns: ['the not-found state is shown dark and keeps its current wording'],
    run: async (ctx) => {
      for (const path of ctx.missing) {
        await open(ctx, path);
        const n = ctx.page.locator('.notice-error');
        await n.waitFor();
        await assertReadable(ctx, n, `the not-found notice for ${path}`);
        ctx.assert((await n.innerText()).trim().length > 0, 'not-found notice has no wording');
        await ctx.page.getByRole('link', { name: /Back to/ }).waitFor();
      }
    },
  },
];
