/* eslint-disable -- generated code */
export default [
  {
    patterns: ['any page is open'],
    run: async (ctx) => {
      await ctx.page.goto(ctx.baseUrl + '/clients');
      await ctx.page.getByLabel('Acting as', { exact: true }).waitFor();
    },
  },
  {
    patterns: ['the user looks at the top bar'],
    run: async (ctx) => {
      await ctx.page.getByLabel('Acting as', { exact: true }).waitFor();
    },
  },
  {
    patterns: [
      'the Acting as picker shows Advisor, Supervising Principal, Operations and Tax Operations',
    ],
    run: async (ctx) => {
      const texts = await ctx.page
        .getByLabel('Acting as', { exact: true })
        .getByRole('option')
        .allTextContents();
      const got = texts.map((t) => t.trim());
      for (const want of ['Advisor', 'Supervising Principal', 'Operations', 'Tax Operations']) {
        ctx.assert(got.includes(want), `Acting as picker lacks "${want}"; has: ${got.join(', ')}`);
      }
    },
  },
  {
    patterns: ['a client lives in NJ and the user is acting as Advisor'],
    run: async (ctx) => {
      await ctx.page.goto(ctx.baseUrl + '/clients/C-1001');
      await ctx.page.getByLabel('Acting as', { exact: true }).selectOption({ label: 'Advisor' });
      await ctx.page.getByRole('region', { name: 'Mailing address', exact: true }).waitFor();
    },
  },
  {
    patterns: ['the Advisor submits a valid new NJ address that differs from the current address'],
    run: async (ctx) => {
      const form = ctx.page.getByRole('region', { name: 'Change mailing address', exact: true });
      await form.getByLabel('Street address', { exact: true }).fill('10 Main Street');
      await form.getByLabel('City', { exact: true }).fill('Newark');
      await form.getByLabel('State', { exact: true }).selectOption('NJ');
      await form.getByLabel('ZIP code', { exact: true }).fill('07102');
      await form.getByRole('button', { name: 'Submit address change', exact: true }).click();
      await ctx.page.getByRole('article').first().waitFor();
    },
  },
  {
    patterns: ["the new address is shown as the client's effective mailing address"],
    run: async (ctx) => {
      const text = await ctx.page.getByTestId('effective-address').innerText();
      ctx.assert(text.includes('10 Main Street'), `effective address is "${text}"`);
    },
  },
  {
    patterns: [
      'the change card shows no Supervising Principal approval step and no Tax Operations approval step',
    ],
    run: async (ctx) => {
      const card = ctx.page.getByRole('article').first();
      const steps = card.getByRole('list', { name: 'Progress', exact: true });
      await steps.waitFor();
      const labels = await steps.locator('.step-label').allTextContents();
      ctx.assert(labels.length > 0, 'no steps shown');
      const bad = labels.filter((l) => /principal|tax/i.test(l));
      ctx.assert(bad.length === 0, `unexpected approval steps: ${bad.join(', ')}`);
    },
  },
  {
    patterns: ['the client is not shown as waiting for approval'],
    run: async (ctx) => {
      const card = ctx.page.getByRole('region', { name: 'Mailing address', exact: true });
      const n = await card.locator('.pending-note').count();
      ctx.assert(n === 0, 'mailing address shows a pending note');
      const cur = await ctx.page.locator('article [aria-current="step"]').count();
      ctx.assert(cur === 0, 'a change has a step waiting for a person');
    },
  },
];
