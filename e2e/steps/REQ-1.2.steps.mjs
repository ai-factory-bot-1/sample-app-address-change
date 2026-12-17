/* eslint-disable -- generated code */
export default [
  {
    patterns: ['the user is acting as Advisor'],
    run: async (ctx) => {
      await ctx.page.goto(ctx.baseUrl + '/');
      await ctx.page.getByLabel('Acting as', { exact: true }).selectOption({ label: 'Advisor' });
    },
  },
  {
    patterns: ['the user chooses Tax Operations in the Acting as picker'],
    run: async (ctx) => {
      await ctx.page
        .getByLabel('Acting as', { exact: true })
        .selectOption({ label: 'Tax Operations' });
    },
  },
  {
    patterns: ['the user reloads the app'],
    run: async (ctx) => {
      await ctx.page.reload();
      await ctx.page.getByLabel('Acting as', { exact: true }).waitFor();
    },
  },
  {
    patterns: ['the Acting as picker shows Tax Operations as the selected role'],
    run: async (ctx) => {
      const sel = ctx.page.getByLabel('Acting as', { exact: true });
      const text = await sel.locator('option:checked').innerText();
      ctx.assert(text.trim() === 'Tax Operations', 'selected role is "' + text + '"');
    },
  },
  {
    patterns: ['the top bar shows a user name and Tax Operations as the role'],
    run: async (ctx) => {
      const name = (await ctx.page.locator('header .user-name').innerText()).trim();
      ctx.assert(name.length > 0, 'no user name in top bar');
      const text = await ctx.page
        .getByLabel('Acting as', { exact: true })
        .locator('option:checked')
        .innerText();
      ctx.assert(text.trim() === 'Tax Operations', 'role in top bar is "' + text + '"');
    },
  },
  {
    patterns: ['a client page is open'],
    run: async (ctx) => {
      await ctx.page.goto(ctx.baseUrl + '/clients');
      await ctx.page.locator('a[href^="/clients/"]').first().click();
      await ctx.page.getByRole('region', { name: 'Change mailing address', exact: true }).waitFor();
    },
  },
  {
    patterns: ['the Change mailing address card shows no address change form'],
    run: async (ctx) => {
      const card = ctx.page.getByRole('region', { name: 'Change mailing address', exact: true });
      await card.waitFor();
      const n =
        (await card.locator('form').count()) +
        (await card.locator('input, select, textarea').count());
      ctx.assert(n === 0, 'address change form is shown');
    },
  },
];
