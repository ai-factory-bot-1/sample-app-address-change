/* eslint-disable -- generated code */
const CID = 'C-1001';
const SP_NAME = 'Priya Shah';
const TAX_NAME = 'Taylor Brooks';
let st25 = {};

async function apiGet(ctx, path) {
  const res = await ctx.page.request.get(ctx.baseUrl + path);
  return res.json();
}

async function openAs(ctx, role, path) {
  await ctx.page.goto(ctx.baseUrl + '/clients');
  await ctx.page.evaluate((r) => window.localStorage.setItem('advisor-workstation.role', r), role);
  await ctx.page.goto(ctx.baseUrl + path);
  await ctx.page.getByLabel('Acting as').waitFor();
}

const stage = (ctx, text) =>
  ctx.page
    .getByRole('list', { name: 'Progress' })
    .first()
    .locator('li')
    .filter({ hasText: text })
    .first();

async function errorsNameRole(ctx, label) {
  const view = await apiGet(ctx, `/api/clients/${CID}`);
  const change = view.addressChanges[0];
  const wrong = [
    { name: 'Alex Morgan', role: 'ADVISOR' },
    { name: 'Sam Rivera', role: 'OPERATIONS' },
    label === 'Tax Operations'
      ? { name: SP_NAME, role: 'SUPERVISING_PRINCIPAL' }
      : { name: TAX_NAME, role: 'TAX_OPERATIONS' },
  ];
  for (const actor of wrong) {
    const res = await ctx.page.request.post(
      ctx.baseUrl + `/api/address-changes/${change.id}/approve`,
      {
        data: { actor },
        headers: { 'content-type': 'application/json' },
      },
    );
    ctx.assert(!res.ok(), `${actor.role} approval was accepted`);
    const msg = (await res.json())?.error?.message ?? '';
    ctx.assert(msg.includes(label), `Error for ${actor.role} does not name ${label}: ${msg}`);
  }
}

async function pageNames(ctx, label) {
  const text = await ctx.page.getByRole('article').first().innerText();
  ctx.assert(new RegExp(label, 'i').test(text), `Page does not name ${label} as awaited: ${text}`);
  ctx.assert(/wait|await/i.test(text), 'Page does not say a role is awaited');
}

export default [
  {
    patterns: ['the entries recorded before the approvals are unchanged'],
    run: async (ctx) => {
      const view = await apiGet(ctx, `/api/clients/${CID}`);
      const h = view.addressChanges[0].history;
      ctx.assert(h.length >= 3, `Expected request plus two approvals, got ${h.length}`);
      ctx.assert(
        h[0].action !== 'Approved',
        `First entry should be the request, got ${h[0].action}`,
      );
      ctx.assert(h[0].actor === 'Alex Morgan', `First entry actor changed: ${h[0].actor}`);
      ctx.assert(
        h.slice(1).every((e) => e.action === 'Approved'),
        'Entries before the approvals were altered',
      );
    },
  },
  {
    patterns: ['the error names the Supervising Principal role as the one awaited'],
    run: async (ctx) => errorsNameRole(ctx, 'Supervising Principal'),
  },
  {
    patterns: ['the error names the Tax Operations role as the one awaited'],
    run: async (ctx) => errorsNameRole(ctx, 'Tax Operations'),
  },
  {
    patterns: ['the page names the Supervising Principal as the role awaited'],
    run: async (ctx) => pageNames(ctx, 'Supervising Principal'),
  },
  {
    patterns: ['the page names Tax Operations as the role awaited'],
    run: async (ctx) => pageNames(ctx, 'Tax Operations'),
  },
  {
    patterns: ['the Tax Operations stage is shown as upcoming'],
    run: async (ctx) => {
      const li = stage(ctx, /Tax Operations/);
      await li.waitFor();
      const cls = (await li.getAttribute('class')) ?? '';
      ctx.assert(
        cls.includes('is-upcoming'),
        `Tax Operations stage not upcoming: ${await li.innerText()}`,
      );
    },
  },
  {
    patterns: ['the status badge shows the change as awaiting approval'],
    run: async (ctx) => {
      const b = ctx.page.getByRole('article').first().locator('.badge').first();
      await b.waitFor();
      const t = await b.innerText();
      ctx.assert(/awaiting approval/i.test(t), `Badge says: ${t}`);
    },
  },
  {
    patterns: ["the Supervising Principal stage is shown as done with that approver's name"],
    run: async (ctx) => {
      const li = stage(ctx, /Principal/);
      await li.waitFor();
      const cls = (await li.getAttribute('class')) ?? '';
      const t = await li.innerText();
      ctx.assert(cls.includes('is-done'), `Supervising Principal stage not done: ${t}`);
      ctx.assert(t.includes(SP_NAME), `Approver name missing: ${t}`);
    },
  },
  {
    patterns: ['the status badge shows the change as awaiting Tax Operations'],
    run: async (ctx) => {
      const b = ctx.page.getByRole('article').first().locator('.badge').first();
      await b.waitFor();
      const t = await b.innerText();
      ctx.assert(/awaiting tax operations/i.test(t), `Badge says: ${t}`);
    },
  },
  {
    patterns: ["the Tax Operations stage is shown as done with that approver's name"],
    run: async (ctx) => {
      const li = stage(ctx, /Tax Operations/);
      await li.waitFor();
      const cls = (await li.getAttribute('class')) ?? '';
      const t = await li.innerText();
      ctx.assert(cls.includes('is-done'), `Tax Operations stage not done: ${t}`);
      ctx.assert(t.includes(TAX_NAME), `Approver name missing: ${t}`);
    },
  },
  {
    patterns: [
      'the Advisor is told the new address does not take effect until both approvals are done',
    ],
    run: async (ctx) => {
      const t = await ctx.page.locator('.route-hint').innerText();
      ctx.assert(
        /(before|until)/i.test(t) &&
          /effect/i.test(t) &&
          /Supervising Principal/i.test(t) &&
          /Tax Operations/i.test(t),
        `Hint does not say address waits for both approvals: ${t}`,
      );
    },
  },
  {
    patterns: ['the application confirms that the new address is effective'],
    run: async (ctx) => {
      const t = await ctx.page.locator('.notice').first().innerText();
      ctx.assert(/effective/i.test(t) && !/not (yet )?effective/i.test(t), `Confirmation: ${t}`);
    },
  },
  {
    patterns: [
      'an Advisor is preparing an address change for a client that stays in the same state',
    ],
    run: async (ctx) => {
      st25 = {};
      await openAs(ctx, 'ADVISOR', `/clients/${CID}`);
      await ctx.page.getByRole('region', { name: 'Change mailing address' }).waitFor();
      await ctx.page.getByLabel('Street address').fill('99 Witherspoon Street');
      await ctx.page.getByLabel('City').fill('Princeton');
      await ctx.page.getByLabel('State').selectOption('NJ');
      await ctx.page.getByLabel('ZIP code').fill('08540');
    },
  },
  {
    patterns: ['the Advisor submits the change'],
    run: async (ctx) => {
      await ctx.page.getByRole('button', { name: /submit address change/i }).click();
      await ctx.page.locator('.notice').first().waitFor();
      const view = await apiGet(ctx, `/api/clients/${CID}`);
      st25.changeId = view.addressChanges[0]?.id;
    },
  },
  {
    patterns: ['the change has no approval step'],
    run: async (ctx) => {
      const li = ctx.page.getByRole('list', { name: 'Progress' }).first().locator('li');
      await li.first().waitFor();
      const t = await ctx.page.getByRole('list', { name: 'Progress' }).first().innerText();
      ctx.assert(!/Principal|Tax Operations/i.test(t), `Approval step shown: ${t}`);
    },
  },
  {
    patterns: ['no tax documents are flagged on the change'],
    run: async (ctx) => {
      await ctx.page.getByRole('article').first().waitFor();
      const n = await ctx.page.getByRole('article').first().locator('.docs').count();
      ctx.assert(n === 0, 'Tax documents are flagged on the change');
    },
  },
  {
    patterns: ['the summary counts the change as awaiting approval'],
    run: async (ctx) => {
      const stat = ctx.page
        .locator('.summary .stat')
        .filter({ hasText: /to approve/i })
        .first();
      await stat.waitFor();
      const v = Number((await stat.locator('.figure').innerText()).trim());
      ctx.assert(v >= 1, `Approval count is ${v}`);
    },
  },
  {
    patterns: ['the summary notes that the change is waiting for the acting user'],
    run: async (ctx) => {
      const stat = ctx.page
        .locator('.summary .stat')
        .filter({ hasText: /to approve/i })
        .first();
      const t = await stat.locator('.stat-note').innerText();
      ctx.assert(/waiting for you/i.test(t), `Summary note: ${t}`);
    },
  },
  {
    patterns: ['an Advisor opens the client list'],
    run: async (ctx) => {
      await openAs(ctx, 'ADVISOR', '/clients');
      await ctx.page.locator('.summary').waitFor();
    },
  },
  {
    patterns: ['a user opens the client list'],
    run: async (ctx) => {
      await openAs(ctx, 'ADVISOR', '/clients');
      await ctx.page.locator('.summary').waitFor();
    },
  },
  {
    patterns: ["the client's row is marked as needing a person"],
    run: async (ctx) => {
      const row = ctx.page.locator('tr').filter({ hasText: CID }).first();
      await row.waitFor();
      const cls = (await row.getAttribute('class')) ?? '';
      ctx.assert(cls.includes('needs-person'), `Row not marked: ${cls}`);
    },
  },
  {
    patterns: ['the address change column shows Awaiting Tax Operations'],
    run: async (ctx) => {
      const row = ctx.page.locator('tr').filter({ hasText: CID }).first();
      const cell = row.locator('td').nth(4);
      const t = await cell.innerText();
      ctx.assert(/Awaiting Tax Operations/i.test(t), `Address change column: ${t}`);
    },
  },
  {
    patterns: ['a user selects Tax Operations in the acting-role picker'],
    run: async (ctx) => {
      await ctx.page.goto(ctx.baseUrl + '/clients');
      await ctx.page.getByLabel('Acting as').selectOption({ label: 'Tax Operations' });
    },
  },
  {
    patterns: ['the top bar is shown'],
    run: async (ctx) => {
      await ctx.page.locator('header.topbar').waitFor();
    },
  },
  {
    patterns: [
      'the top bar shows the fixed demo user for Tax Operations with their name and initials',
    ],
    run: async (ctx) => {
      const chip = ctx.page.locator('header.topbar .user-chip');
      const t = await chip.innerText();
      ctx.assert(t.includes(TAX_NAME), `Top bar user: ${t}`);
      ctx.assert(/\bTB\b/.test(t), `Initials TB missing: ${t}`);
    },
  },
  {
    patterns: ['the API accepts the Tax Operations role as a valid actor'],
    run: async (ctx) => {
      const res = await ctx.page.request.get(ctx.baseUrl + `/api/clients/${CID}`);
      const view = await res.json();
      const c = view.addressChanges[0];
      ctx.assert(
        c.status === 'EFFECTIVE' &&
          c.history.some((e) => e.action === 'Approved' && e.actor === TAX_NAME),
        `Tax Operations approval was not recorded (status ${c.status})`,
      );
    },
  },
];
