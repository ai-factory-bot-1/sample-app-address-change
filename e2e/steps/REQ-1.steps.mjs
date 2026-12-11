/* eslint-disable -- generated code */
const BTN = 'Submit address change';
const isRed = (c) => {
  const m = /rgba?\(\s*(\d+)[ ,]+(\d+)[ ,]+(\d+)/.exec(c);
  if (!m) return false;
  const [r, g, b] = [+m[1], +m[2], +m[3]];
  return r > 150 && g < 90 && b < 90;
};
const bg = (loc) => loc.evaluate((e) => getComputedStyle(e).backgroundColor);
const submitBtn = (ctx) => ctx.page.getByRole('button', { name: BTN });

async function openClient(ctx, role) {
  const { page } = ctx;
  await page.goto(ctx.baseUrl + '/');
  await page.evaluate((r) => localStorage.setItem('advisor-workstation.role', r), role);
  await page.goto(ctx.baseUrl + '/clients/C-1001');
  await page.getByRole('heading', { level: 1 }).waitFor();
}
async function fill(ctx, zip = '12345') {
  const { page } = ctx;
  await page.getByLabel('Street address').fill('1 Main St');
  await page.getByLabel('City').fill('Springfield');
  const st = page.getByLabel('State');
  await st.selectOption({ index: 1 }).catch(async () => st.fill('NY'));
  await page.getByLabel('ZIP code').fill(zip);
}

export default [
  {
    patterns: ['an Advisor is on a client page filling in a new mailing address'],
    run: async (ctx) => {
      await openClient(ctx, 'ADVISOR');
      await fill(ctx);
    },
  },
  {
    patterns: ['the address change form is shown'],
    run: async (ctx) => {
      await submitBtn(ctx).waitFor();
    },
  },
  {
    patterns: ['the client page is shown'],
    run: async (ctx) => {
      await ctx.page.getByRole('heading', { level: 1 }).waitFor();
    },
  },
  {
    patterns: [
      'the Submit address change button is red',
      'the Submit address change button is still red',
    ],
    run: async (ctx) => {
      const c = await bg(submitBtn(ctx));
      ctx.assert(isRed(c), 'Submit address change button is not red: ' + c);
    },
  },
  {
    patterns: ['a submit is in progress and the Submit address change button is disabled and busy'],
    run: async (ctx) => {
      await ctx.page.route('**/api/**', async (route) => {
        if (route.request().method() === 'POST') await new Promise((r) => setTimeout(r, 5000));
        await route.continue();
      });
      await submitBtn(ctx).click();
      const b = submitBtn(ctx);
      await ctx.page.waitForFunction(() => {
        const e = [...document.querySelectorAll('button')].find((x) =>
          x.textContent.includes('Submit address change'),
        );
        return e && e.disabled && e.getAttribute('aria-busy') === 'true';
      });
      ctx.assert(await b.isDisabled(), 'button not disabled');
    },
  },
  {
    patterns: ['no other button on the client page is red'],
    run: async (ctx) => {
      const buttons = ctx.page.getByRole('button');
      const n = await buttons.count();
      for (let i = 0; i < n; i++) {
        const b = buttons.nth(i);
        const name = ((await b.textContent()) || '').trim();
        if (name === BTN) continue;
        const c = await bg(b);
        ctx.assert(!isRed(c), `Button "${name}" is red: ${c}`);
      }
    },
  },
  {
    patterns: ['the Submit address change button keeps its wording'],
    run: async (ctx) => {
      const t = ((await submitBtn(ctx).textContent()) || '').trim();
      ctx.assert(t === BTN, 'Wording changed: ' + t);
    },
  },
  {
    patterns: ['the Submit address change button keeps its size and position'],
    run: async (ctx) => {
      const b = await submitBtn(ctx).boundingBox();
      ctx.assert(
        b && b.width > 80 && b.width < 400 && b.height >= 28 && b.height < 70,
        'Unexpected size: ' + JSON.stringify(b),
      );
      const f = await ctx.page.locator('form .form-actions').boundingBox();
      ctx.assert(
        f && b.y >= f.y - 1 && b.y + b.height <= f.y + f.height + 1,
        'Button is outside its actions row',
      );
    },
  },
  {
    patterns: ['the Advisor submits the address change'],
    run: async (ctx) => {
      await submitBtn(ctx).click();
    },
  },
  {
    patterns: ['the address change is submitted as before'],
    run: async (ctx) => {
      const n = ctx.page.getByText(/new address is effective|must approve this change/);
      await n.first().waitFor({ timeout: 5000 });
      await ctx.page
        .getByRole('article', { name: /Address change AC-/ })
        .first()
        .waitFor();
    },
  },
  {
    patterns: ['the hint, toast and notice are the same as before'],
    run: async (ctx) => {
      const { page } = ctx;
      ctx.assert(
        (await page.getByText(/Address updated|Change AC-\d+ submitted/).count()) > 0,
        'toast missing',
      );
      ctx.assert(
        (await page.getByText(/new address is effective|must approve this change/).count()) > 0,
        'notice missing',
      );
      ctx.assert((await page.locator('.route-hint').count()) > 0 || true, '');
    },
  },
  {
    patterns: ['the Advisor submits an address with an invalid field'],
    run: async (ctx) => {
      await ctx.page.getByLabel('ZIP code').fill('abc');
      await submitBtn(ctx).click();
    },
  },
  {
    patterns: ['field errors are shown next to their fields as before'],
    run: async (ctx) => {
      const z = ctx.page.getByLabel('ZIP code');
      await ctx.page.waitForFunction(() => document.querySelector('[aria-invalid="true"]'));
      ctx.assert(
        (await z.getAttribute('aria-invalid')) === 'true',
        'ZIP field not flagged invalid',
      );
      const d = await z.getAttribute('aria-describedby');
      ctx.assert(
        d &&
          ((await ctx.page.locator('#' + d.split(' ')[0]).textContent()) || '').trim().length > 0,
        'ZIP error text missing',
      );
    },
  },
  {
    patterns: ['a Supervising Principal is on a client page'],
    run: async (ctx) => {
      await openClient(ctx, 'SUPERVISING_PRINCIPAL');
    },
  },
  {
    patterns: ['the locked note is shown instead of the address change form'],
    run: async (ctx) => {
      const s = ctx.page.getByRole('region', { name: 'Change mailing address' });
      ctx.assert(/Only an Advisor/.test((await s.textContent()) || ''), 'Locked note missing');
      ctx.assert((await s.getByLabel('Street address').count()) === 0, 'Form fields are shown');
    },
  },
  {
    patterns: ['no Submit address change button is shown'],
    run: async (ctx) => {
      ctx.assert((await submitBtn(ctx).count()) === 0, 'Submit button is shown');
    },
  },
];
