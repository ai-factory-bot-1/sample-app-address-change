/* eslint-disable -- generated code */
export default [
  {
    patterns: ["the Advisor submits an address in the same state as the client's current state"],
    run: async (ctx) => {
      const res = await ctx.page.request.get(ctx.baseUrl + '/api/clients/C-1001');
      const view = await res.json();
      const state = view.client.effectiveAddress.state;
      const p = ctx.page;
      await p.getByLabel('Street address').fill('22 Elm Street');
      await p.getByLabel('City').fill('Springfield');
      await p.getByLabel('State').selectOption(state);
      await p.getByLabel('ZIP code').fill(view.client.effectiveAddress.postalCode || '10001');
      await p.getByRole('button', { name: /submit address change/i }).click();
      await p.getByRole('article').first().waitFor();
    },
  },
  {
    patterns: ['the change shows no approval step'],
    run: async (ctx) => {
      const article = ctx.page.getByRole('article').first();
      await article.waitFor();
      const text = await article.innerText();
      ctx.assert(
        !/principal approval/i.test(text),
        `Change shows a Principal approval step: ${text}`,
      );
      ctx.assert(
        !/tax operations approval/i.test(text),
        `Change shows a Tax Operations approval step: ${text}`,
      );
    },
  },
];
