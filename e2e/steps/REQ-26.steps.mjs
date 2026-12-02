/* eslint-disable -- generated code */
export default [
  {
    patterns: ['Applications exist'],
    run: async (ctx) => {
      await ctx.page.goto(ctx.baseUrl + '/applications');
    },
  },
  {
    patterns: ['An Advisor opens the Account opening page'],
    run: async (ctx) => {
      await ctx.page.goto(ctx.baseUrl + '/applications');
      await ctx.page.getByRole('link', { name: 'Start new application' }).first().waitFor();
    },
  },
  {
    patterns: ['The Start new application button in the header is green'],
    run: async (ctx) => {
      const btn = ctx.page.getByRole('link', { name: 'Start new application' }).first();
      await btn.waitFor();
      const m = (await btn.evaluate((e) => getComputedStyle(e).backgroundColor))
        .match(/\d+(\.\d+)?/g)
        .map(Number);
      const [r, g, b] = m;
      ctx.assert(g > r && g > b, 'Button background is not green: rgb(' + [r, g, b] + ')');
    },
  },
];
