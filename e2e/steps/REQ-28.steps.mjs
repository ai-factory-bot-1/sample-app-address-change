/* eslint-disable -- generated code */
export default [
  {
    patterns: ['an Advisor opens the Account opening page'],
    run: async (ctx) => {
      await ctx.page.goto(ctx.baseUrl + '/applications');
      await ctx.page
        .getByLabel('Acting as')
        .selectOption({ label: 'Advisor' })
        .catch(() => {});
    },
  },
  {
    patterns: ['the Start new application button is displayed in green'],
    run: async (ctx) => {
      const el = ctx.page.getByRole('link', { name: 'Start new application' }).first();
      await el.waitFor();
      const bg = await el.evaluate((e) => getComputedStyle(e).backgroundColor);
      const m = bg.match(/[\d.]+/g)?.map(Number) ?? [];
      const [r, g, b] = m;
      ctx.assert(m.length >= 3 && g > r && g > b && g > 80, `Expected green background, got ${bg}`);
    },
  },
];
