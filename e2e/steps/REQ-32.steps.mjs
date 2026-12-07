/* eslint-disable -- generated code */
const CID = 'C-1001';

async function view(ctx) {
  const res = await ctx.page.request.get(ctx.baseUrl + `/api/clients/${CID}`);
  ctx.assert(res.ok(), 'Could not load the client through the API');
  return res.json();
}

export default [
  {
    patterns: [
      "the Advisor submits a valid address in the same state as the client's current address",
    ],
    run: async (ctx) => {
      const p = ctx.page;
      const before = await view(ctx);
      const cur = before.client.effectiveAddress;
      await p.getByLabel('Street address').fill('77 Same State Avenue');
      await p.getByLabel('City').fill(cur.city);
      await p.getByLabel('State').selectOption(cur.state);
      await p.getByLabel('ZIP code').fill(cur.postalCode);
      await p.getByRole('button', { name: /submit address change/i }).click();
      await p
        .locator('.notice, [role="status"], .toast')
        .first()
        .waitFor({ timeout: 5000 })
        .catch(() => {});
      await p.waitForTimeout(500);
    },
  },
  {
    patterns: ['the change is effective without any approval'],
    run: async (ctx) => {
      const v = await view(ctx);
      const c = v.addressChanges[0];
      ctx.assert(c, 'No address change was recorded');
      ctx.assert(c.status === 'EFFECTIVE', `Expected EFFECTIVE, got ${c.status}`);
      const approvals = (c.history || []).filter((h) => h.action === 'Approved');
      ctx.assert(approvals.length === 0, 'The change recorded an approval');
    },
  },
  {
    patterns: ['the client has no address change waiting for approval'],
    run: async (ctx) => {
      const v = await view(ctx);
      const pending = v.addressChanges.filter((c) => /PENDING/.test(c.status));
      ctx.assert(pending.length === 0, `Found ${pending.length} change(s) waiting for approval`);
    },
  },
];
