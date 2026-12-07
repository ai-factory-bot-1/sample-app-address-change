/* eslint-disable -- generated code */
const client = '/api/clients/C-1001';
let original;
async function view(ctx) {
  const res = await ctx.page.request.get(ctx.baseUrl + client);
  ctx.assert(res.ok(), 'Could not load client');
  return res.json();
}
const card = (ctx) => ctx.page.getByRole('article').first();
const row = (ctx) => ctx.page.getByRole('row').filter({ hasText: 'C-1001' });
async function submit(ctx, same) {
  const before = await view(ctx);
  original = before.client.effectiveAddress;
  const state = same ? original.state : original.state === 'TX' ? 'CA' : 'TX';
  await ctx.page.getByLabel('Street address').fill('10 Main Street');
  await ctx.page.getByLabel('City').fill('Austin');
  await ctx.page.getByLabel('State').selectOption(state);
  await ctx.page.getByLabel('ZIP code').fill('73301');
  await ctx.page.getByRole('button', { name: 'Submit address change' }).click();
  await ctx.page.locator('.notice').first().waitFor();
}
export default [
  {
    patterns: ['the Advisor submits a new mailing address in a different state'],
    run: async (ctx) => submit(ctx, false),
  },
  {
    patterns: [
      "the Advisor submits a new mailing address in the same state as the client's current address",
    ],
    run: async (ctx) => submit(ctx, true),
  },
  {
    patterns: ['the change awaits Supervising Principal approval'],
    run: async (ctx) => {
      const v = await view(ctx);
      ctx.assert(
        v.addressChanges[0].status === 'PENDING_PRINCIPAL_APPROVAL',
        'Change is not awaiting Supervising Principal',
      );
    },
  },
  {
    patterns: ["the client's current address remains the effective mailing address"],
    run: async (ctx) => {
      const v = await view(ctx);
      ctx.assert(
        JSON.stringify(v.client.effectiveAddress) === JSON.stringify(original),
        'Current address changed',
      );
    },
  },
  {
    patterns: ['the two state tax documents are flagged for the change'],
    run: async (ctx) => {
      const v = await view(ctx);
      const docs = v.addressChanges[0].flaggedDocuments;
      ctx.assert(
        docs.length === 2 &&
          docs.some((d) => /state.*tax.*residency/i.test(d)) &&
          docs.some((d) => /state.*withholding/i.test(d)),
        `Expected state tax residency and withholding documents: ${docs}`,
      );
    },
  },
  {
    patterns: ['the approval is recorded in the change history'],
    run: async (ctx) => {
      const v = await view(ctx);
      const h = v.addressChanges[0].history;
      ctx.assert(
        h.some(
          (e) =>
            e.action === 'Approved' &&
            e.actor === 'Priya Shah' &&
            e.role === 'SUPERVISING_PRINCIPAL' &&
            e.at,
        ),
        'Principal approval missing from history',
      );
    },
  },
  {
    patterns: ['the two approvals appear oldest first'],
    run: async (ctx) => {
      const items = ctx.page
        .getByRole('region', { name: 'History' })
        .first()
        .locator('li')
        .filter({ hasText: 'Approved' });
      ctx.assert((await items.count()) === 2, 'Expected two approval entries');
      const a = Date.parse(await items.nth(0).locator('time').getAttribute('datetime'));
      const b = Date.parse(await items.nth(1).locator('time').getAttribute('datetime'));
      ctx.assert(Number.isFinite(a) && Number.isFinite(b) && a <= b, 'Approvals not oldest first');
    },
  },
  {
    patterns: ['the entries recorded earlier in the change remain unchanged'],
    run: async (ctx) => {
      const v = await view(ctx);
      const c = v.addressChanges[0];
      const first = c.history[0];
      ctx.assert(
        first &&
          first.at === c.requestedAt &&
          first.actor === c.requestedBy &&
          /request/i.test(first.action),
        'Original request history does not match request',
      );
    },
  },
  {
    patterns: [
      'the change card makes clear that the new address takes effect only after both approvals',
    ],
    run: async (ctx) => {
      const text = await card(ctx).innerText();
      const steps = card(ctx).getByRole('list', { name: 'Progress' });
      const principal = steps.locator('li').filter({ hasText: /principal/i });
      const tax = steps.locator('li').filter({ hasText: /tax operations/i });
      const effect = steps.locator('li').filter({ hasText: /in effect/i });
      const items = await steps.locator('li').allTextContents();
      ctx.assert(
        ((await principal.getAttribute('class')) || '').includes('is-done') &&
          (await tax.getAttribute('aria-current')) === 'step' &&
          /after approval/i.test(await effect.innerText()) &&
          items.findIndex((x) => /principal/i.test(x)) <
            items.findIndex((x) => /tax operations/i.test(x)) &&
          items.findIndex((x) => /tax operations/i.test(x)) <
            items.findIndex((x) => /in effect/i.test(x)),
        `Card does not show both approvals before effect: ${text}`,
      );
    },
  },
  {
    patterns: [
      'the change card shows a locked note naming Tax Operations as the role being awaited',
    ],
    run: async (ctx) => {
      const text = await card(ctx).locator('.approval').innerText();
      ctx.assert(
        /wait/i.test(text) &&
          /tax operations/i.test(text) &&
          (await card(ctx).locator('.approval .locked').count()) > 0,
        `No locked Tax Operations note: ${text}`,
      );
    },
  },
  {
    patterns: ['the change card shows the awaiting-Tax-Operations status'],
    run: async (ctx) => {
      const text = await card(ctx).locator('header').innerText();
      ctx.assert(
        /tax operations/i.test(text) && /wait|await|pending/i.test(text),
        `Wrong status: ${text}`,
      );
    },
  },
  {
    patterns: ["the Supervising Principal approval step is shown as done with the approver's name"],
    run: async (ctx) => {
      const li = card(ctx)
        .getByRole('list', { name: 'Progress' })
        .locator('li')
        .filter({ hasText: /principal/i });
      ctx.assert(
        ((await li.getAttribute('class')) || '').includes('is-done') &&
          /Priya Shah/i.test(await li.innerText()),
        'Principal step not done with approver',
      );
    },
  },
  {
    patterns: ['the Tax Operations approval step is shown as the current step'],
    aliasOf: 'the Tax Operations stage is identified as awaiting approval',
  },
  {
    patterns: ['a user opens the client list'],
    run: async (ctx) => {
      await ctx.page.goto(ctx.baseUrl + '/clients');
      await row(ctx).waitFor();
    },
  },
  {
    patterns: ['the client is marked as needing a person'],
    run: async (ctx) => {
      ctx.assert(
        ((await row(ctx).getAttribute('class')) || '').includes('needs-person'),
        'Client not marked needs-person',
      );
    },
  },
  {
    patterns: ['the address-change column shows the awaiting-Tax-Operations status'],
    run: async (ctx) => {
      const text = await row(ctx).locator('td').nth(4).innerText();
      ctx.assert(
        /tax operations/i.test(text) && /wait|await|pending/i.test(text),
        `Wrong status: ${text}`,
      );
    },
  },
  {
    patterns: ['the change is counted among the changes to approve'],
    run: async (ctx) => {
      const summary = ctx.page
        .locator('.summary .stat')
        .filter({ hasText: /Address changes to approve/i });
      const count = Number(await summary.locator('.figure').innerText());
      const res = await ctx.page.request.get(ctx.baseUrl + '/api/clients');
      ctx.assert(res.ok(), 'Client list unavailable');
      const list = await res.json();
      const expected = list.clients.filter((c) => c.pendingChangeStatus).length;
      ctx.assert(
        count === expected && count > 0,
        `Expected ${expected} changes to approve, got ${count}`,
      );
    },
  },
  {
    patterns: ['a user turns on the To approve filter in the client list'],
    run: async (ctx) => {
      await ctx.page.goto(ctx.baseUrl + '/clients');
      await ctx.page.getByRole('button', { name: /To approve/i }).click();
    },
  },
  {
    patterns: ['the client whose change awaits Tax Operations is shown'],
    run: async (ctx) => {
      ctx.assert(await row(ctx).isVisible(), 'Awaiting client not shown');
    },
  },
  {
    patterns: ['the change has no approval steps'],
    run: async (ctx) => {
      const steps = await card(ctx).getByRole('list', { name: 'Progress' }).innerText();
      ctx.assert(!/principal|tax operations/i.test(steps), `Unexpected approval steps: ${steps}`);
    },
  },
  {
    patterns: ['no tax documents are flagged for the change'],
    run: async (ctx) => {
      const v = await view(ctx);
      ctx.assert(v.addressChanges[0].flaggedDocuments.length === 0, 'Tax documents flagged');
    },
  },
];
