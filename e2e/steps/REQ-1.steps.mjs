/* eslint-disable -- generated code */
const ID = 'C-1001';
const SEED_EMAIL = 'jordan.lee@example.com';
const ADVISOR = { name: 'Alex Morgan', role: 'ADVISOR' };

const st = (ctx) => (ctx.__req1 ??= { newEmail: 'new.address@example.org' });

async function api(ctx, email) {
  const res = await ctx.page.request.post(`${ctx.baseUrl}/api/clients/${ID}/email`, {
    data: { actor: ADVISOR, email },
  });
  ctx.assert(res.ok(), `API email change failed: ${res.status()} ${await res.text()}`);
}

async function setRole(ctx, role) {
  await ctx.page.goto(ctx.baseUrl + '/clients');
  await ctx.page.evaluate((r) => window.localStorage.setItem('advisor-workstation.role', r), role);
}

async function openClient(ctx) {
  await ctx.page.goto(`${ctx.baseUrl}/clients/${ID}`);
  await ctx.page.getByRole('heading', { level: 1 }).waitFor();
  await ctx.page.getByRole('region', { name: 'Email address' }).waitFor();
}

const header = (ctx) => ctx.page.locator('header.profile');
const emailSection = (ctx) => ctx.page.getByRole('region', { name: 'Email address' });
const historySection = (ctx) => ctx.page.getByRole('region', { name: 'Email history' });

async function ensureOpen(ctx) {
  if (!ctx.page.url().includes(`/clients/${ID}`)) await openClient(ctx);
}

async function enterEmail(ctx, value) {
  await ensureOpen(ctx);
  await ctx.page.locator('#client-email').fill(value);
}

async function expectHeaderEmail(ctx, expected) {
  await openClient(ctx);
  const dd = header(ctx).locator('div:has(> dt:text-is("Email")) > dd');
  const text = (await dd.innerText()).trim();
  ctx.assert(text === expected, `Expected profile email "${expected}", saw "${text}"`);
}

const FIRST = 'first.change@example.org';
const NONE = 'No email address';

export default [
  {
    patterns: ['a client has an email address on file and an Advisor has chosen to remove it'],
    run: async (ctx) => {
      await openClient(ctx);
      await ctx.page.getByRole('button', { name: 'Remove email' }).click();
    },
  },
  {
    patterns: ['an Advisor opens the client page and the client list'],
    run: async (ctx) => {
      await setRole(ctx, 'ADVISOR');
      await openClient(ctx);
      st(ctx).pageText = await header(ctx).innerText();
      await ctx.page.goto(ctx.baseUrl + '/clients');
      await ctx.page.getByRole('link', { name: 'Jordan Lee' }).waitFor();
      st(ctx).listRow = await ctx.page.locator('tr', { hasText: 'Jordan Lee' }).innerText();
    },
  },
  {
    patterns: ['a client has no email address on file'],
    run: async (ctx) => {
      await api(ctx, null);
    },
  },
  {
    patterns: ['a client has an email address on file'],
    run: async (ctx) => {
      await openClient(ctx);
    },
  },
  {
    patterns: [
      'an Advisor sets a new email address for the client on the client page',
      'an Advisor sets a different email address for the client on the client page',
    ],
    run: async (ctx) => {
      await openClient(ctx);
      await enterEmail(ctx, st(ctx).newEmail);
      await ctx.page.getByRole('button', { name: 'Change email' }).click();
      await ctx.page.getByRole('button', { name: 'Confirm email change' }).click();
      await ctx.page.getByText('The new email address is effective.').waitFor();
    },
  },
  {
    patterns: ["the client's email address is the new address"],
    run: async (ctx) => {
      await expectHeaderEmail(ctx, st(ctx).newEmail);
    },
  },
  {
    patterns: [
      'an Advisor enters a value that is not in the usual email form and tries to save it',
    ],
    run: async (ctx) => {
      await openClient(ctx);
      await enterEmail(ctx, 'not-an-email');
      await ctx.page.getByRole('button', { name: 'Change email' }).click();
    },
  },
  {
    patterns: ["'Enter a valid email address' is shown next to the email field"],
    run: async (ctx) => {
      const err = emailSection(ctx).getByText('Enter a valid email address');
      await err.waitFor({ timeout: 3000 });
      const field = ctx.page.locator('#client-email');
      const fb = await field.boundingBox();
      const eb = await err.boundingBox();
      ctx.assert(
        fb && eb && Math.abs(eb.y - fb.y) < 150,
        'Error message is not next to the email field',
      );
    },
  },
  {
    patterns: ["nothing is saved and the client's email address is unchanged"],
    run: async (ctx) => {
      await expectHeaderEmail(ctx, SEED_EMAIL);
      const history = await historySection(ctx).innerText();
      ctx.assert(/No email changes yet/i.test(history), 'An email change was recorded');
    },
  },
  {
    patterns: ['an Advisor has entered a new email address for a client'],
    run: async (ctx) => {
      await openClient(ctx);
      await enterEmail(ctx, st(ctx).newEmail);
    },
  },
  {
    patterns: ['the Advisor is asked to confirm the email change before it is saved'],
    run: async (ctx) => {
      await ctx.page.getByRole('button', { name: 'Change email' }).click();
      await ctx.page.getByRole('alertdialog', { name: 'Confirm email change' }).waitFor();
    },
  },
  {
    patterns: ["the confirmation states which address will become the client's email"],
    run: async (ctx) => {
      const text = await ctx.page
        .getByRole('alertdialog', { name: 'Confirm email change' })
        .innerText();
      ctx.assert(
        text.includes(st(ctx).newEmail),
        `Confirmation does not mention ${st(ctx).newEmail}: ${text}`,
      );
    },
  },
  {
    patterns: ["the client's email address has not yet changed"],
    run: async (ctx) => {
      const dd = header(ctx).locator('div:has(> dt:text-is("Email")) > dd');
      const text = (await dd.innerText()).trim();
      ctx.assert(text === SEED_EMAIL, `Email changed to "${text}" before confirmation`);
      const res = await ctx.page.request.get(`${ctx.baseUrl}/api/clients/${ID}`);
      const json = await res.json();
      ctx.assert(json.client.email === SEED_EMAIL, 'Server email already changed');
    },
  },
  {
    patterns: ['an Advisor has confirmed an email change for a client'],
    run: async (ctx) => {
      await openClient(ctx);
      await enterEmail(ctx, st(ctx).newEmail);
      await ctx.page.getByRole('button', { name: 'Change email' }).click();
      await ctx.page.getByRole('alertdialog', { name: 'Confirm email change' }).waitFor();
    },
  },
  {
    patterns: ['the Advisor confirms the email change'],
    run: async (ctx) => {
      await ctx.page.getByRole('button', { name: 'Confirm email change' }).click();
      await ctx.page.getByRole('alertdialog').waitFor({ state: 'detached' });
    },
  },
  {
    patterns: ['the new email address is effective at once with no approval step'],
    run: async (ctx) => {
      await expectHeaderEmail(ctx, st(ctx).newEmail);
      const body = await ctx.page.locator('main, body').first().innerText();
      ctx.assert(
        !/email[^\n]*(waiting for|needs) approval/i.test(body) &&
          !(await ctx.page.getByRole('button', { name: /approve email/i }).count()),
        'An approval step is shown for the email change',
      );
    },
  },
  {
    patterns: ['no message is sent to the client'],
    run: async (ctx) => {
      const body = await ctx.page.locator('body').innerText();
      ctx.assert(
        !/(notification|message|e-?mail)[^\n]*\b(sent|was sent|has been sent)\b|\bwe('| ha)ve (sent|emailed)|notified/i.test(
          body,
        ),
        'The page says a message was sent to the client',
      );
    },
  },
  {
    patterns: ["an Advisor has changed a client's email address"],
    run: async (ctx) => {
      await api(ctx, st(ctx).newEmail);
    },
  },
  {
    patterns: ["the client's email history is shown"],
    run: async (ctx) => {
      await openClient(ctx);
      await historySection(ctx).waitFor();
    },
  },
  {
    patterns: [
      'a record shows the person who made the change, the time, the old value and the new value',
    ],
    run: async (ctx) => {
      const item = historySection(ctx).locator('li').first();
      const text = await item.innerText();
      ctx.assert(text.includes(ADVISOR.name), `Record lacks the person: ${text}`);
      ctx.assert(text.includes(SEED_EMAIL), `Record lacks the old value: ${text}`);
      ctx.assert(text.includes(st(ctx).newEmail), `Record lacks the new value: ${text}`);
      ctx.assert((await item.locator('time[datetime]').count()) > 0, 'Record lacks a time');
    },
  },
  {
    patterns: ['an email change has been recorded for a client'],
    run: async (ctx) => {
      await api(ctx, st(ctx).newEmail);
    },
  },
  {
    patterns: ['the record cannot be edited or removed afterwards'],
    run: async (ctx) => {
      const section = historySection(ctx);
      ctx.assert((await section.locator('li').count()) > 0, 'No record in the history');
      const n = await section
        .locator('button, input, textarea, select, [contenteditable="true"], a')
        .count();
      ctx.assert(n === 0, 'The history offers controls to edit or remove records');
    },
  },
  {
    patterns: ['a client has more than one email change recorded'],
    run: async (ctx) => {
      await api(ctx, FIRST);
      await api(ctx, st(ctx).newEmail);
    },
  },
  {
    patterns: ['an Advisor opens the client page'],
    run: async (ctx) => {
      await setRole(ctx, 'ADVISOR');
      await openClient(ctx);
    },
  },
  {
    patterns: ["the history of the client's email changes is shown newest first"],
    run: async (ctx) => {
      const items = historySection(ctx).locator('li');
      ctx.assert((await items.count()) >= 2, 'Fewer than two records');
      const t1 = await items.nth(0).innerText();
      const t2 = await items.nth(1).innerText();
      ctx.assert(t1.includes(st(ctx).newEmail), `First record is not the newest: ${t1}`);
      ctx.assert(t2.includes(FIRST), `Second record is not the older one: ${t2}`);
      const d = await historySection(ctx)
        .locator('time[datetime]')
        .evaluateAll((els) => els.map((e) => e.getAttribute('datetime')));
      ctx.assert(
        d.every((v, i) => i === 0 || new Date(d[i - 1]) >= new Date(v)),
        'Times are not newest first',
      );
    },
  },
  {
    patterns: ['the acting role is not Advisor'],
    run: async (ctx) => {
      await setRole(ctx, 'OPERATIONS');
    },
  },
  {
    patterns: ['the user opens the client page', 'a user opens the client page'],
    run: async (ctx) => {
      await openClient(ctx);
    },
  },
  {
    patterns: [
      "a note shows that only an Advisor can change a client's email and to switch role in the top bar",
    ],
    run: async (ctx) => {
      const text = await emailSection(ctx).innerText();
      ctx.assert(/only an advisor/i.test(text), `No Advisor-only note: ${text}`);
      ctx.assert(/switch/i.test(text) && /top bar/i.test(text), `No switch-role note: ${text}`);
    },
  },
  {
    patterns: ['the Advisor is asked to confirm the removal before it is carried out'],
    run: async (ctx) => {
      await ctx.page.getByRole('alertdialog', { name: 'Confirm email removal' }).waitFor();
    },
  },
  {
    patterns: ['the confirmation states that the client will be left with no email address'],
    run: async (ctx) => {
      const text = await ctx.page
        .getByRole('alertdialog', { name: 'Confirm email removal' })
        .innerText();
      ctx.assert(/no email address/i.test(text), `Confirmation lacks the consequence: ${text}`);
    },
  },
  {
    patterns: ["the client's email address has not yet been removed"],
    run: async (ctx) => {
      const dd = header(ctx).locator('div:has(> dt:text-is("Email")) > dd');
      const text = (await dd.innerText()).trim();
      ctx.assert(text === SEED_EMAIL, `Email shows "${text}" before confirmation`);
      const json = await (await ctx.page.request.get(`${ctx.baseUrl}/api/clients/${ID}`)).json();
      ctx.assert(json.client.email === SEED_EMAIL, 'Server email already removed');
    },
  },
  {
    patterns: ["an Advisor has confirmed removing a client's email address"],
    run: async (ctx) => {
      await openClient(ctx);
      await ctx.page.getByRole('button', { name: 'Remove email' }).click();
      await ctx.page.getByRole('alertdialog', { name: 'Confirm email removal' }).waitFor();
    },
  },
  {
    patterns: ['the Advisor confirms the removal'],
    run: async (ctx) => {
      await ctx.page.getByRole('button', { name: 'Confirm email removal' }).click();
      await ctx.page.getByRole('alertdialog').waitFor({ state: 'detached' });
    },
  },
  {
    patterns: ['the client has no email address at once with no approval step'],
    run: async (ctx) => {
      await expectHeaderEmail(ctx, NONE);
      const body = await ctx.page.locator('body').innerText();
      ctx.assert(
        !/email[^\n]*(waiting for|needs) approval/i.test(body),
        'An approval step is shown for the removal',
      );
    },
  },
  {
    patterns: [
      "an Advisor has removed a client's email address",
      "a client's email address has been removed",
    ],
    run: async (ctx) => {
      await api(ctx, null);
    },
  },
  {
    patterns: ['a record shows the person who made the removal, the time and the removed value'],
    run: async (ctx) => {
      const item = historySection(ctx).locator('li').first();
      const text = await item.innerText();
      ctx.assert(text.includes(ADVISOR.name), `Record lacks the person: ${text}`);
      ctx.assert(text.includes(SEED_EMAIL), `Record lacks the removed value: ${text}`);
      ctx.assert((await item.locator('time[datetime]').count()) > 0, 'Record lacks a time');
    },
  },
  {
    patterns: [
      'the record appears in the email history newest first and cannot be edited or removed afterwards',
    ],
    run: async (ctx) => {
      const section = historySection(ctx);
      const first = await section.locator('li').first().innerText();
      ctx.assert(
        /removed/i.test(first) || first.includes(SEED_EMAIL),
        `Newest record is not the removal: ${first}`,
      );
      const n = await section
        .locator('button, input, textarea, select, [contenteditable="true"], a')
        .count();
      ctx.assert(n === 0, 'The history offers controls to edit or remove records');
    },
  },
  {
    patterns: ['the client page shows that the client has no email address'],
    run: async (ctx) => {
      await expectHeaderEmail(ctx, NONE);
    },
  },
  {
    patterns: ['the client list shows that the client has no email address'],
    run: async (ctx) => {
      if (!/\/clients\/?$/.test(new URL(ctx.page.url()).pathname)) {
        await ctx.page.goto(ctx.baseUrl + '/clients');
      }
      const row = ctx.page.locator('tr', { hasText: 'Jordan Lee' });
      await row.waitFor();
      const text = await row.innerText();
      ctx.assert(text.includes(NONE), `List row lacks "${NONE}": ${text}`);
    },
  },
  {
    patterns: ['neither a blank nor the old address is shown'],
    run: async (ctx) => {
      await openClient(ctx);
      const dd = header(ctx).locator('div:has(> dt:text-is("Email")) > dd');
      const head = (await dd.innerText()).trim();
      ctx.assert(head !== '', 'Profile email is blank');
      ctx.assert(!head.includes(SEED_EMAIL), 'Profile still shows the old address');
      await ctx.page.goto(ctx.baseUrl + '/clients');
      const row = ctx.page.locator('tr', { hasText: 'Jordan Lee' });
      await row.waitFor();
      const text = await row.innerText();
      ctx.assert(!text.includes(SEED_EMAIL), 'List still shows the old address');
      ctx.assert(/no email/i.test(text), `List row shows no "no email" text (blank?): ${text}`);
    },
  },
  {
    patterns: ["the profile header shows the client's current email address"],
    run: async (ctx) => {
      await expectHeaderEmail(ctx, SEED_EMAIL);
    },
  },
  {
    patterns: ['the profile header shows that the client has no email address'],
    run: async (ctx) => {
      await expectHeaderEmail(ctx, NONE);
    },
  },
  {
    patterns: ['a user opens the client list'],
    run: async (ctx) => {
      await ctx.page.goto(ctx.baseUrl + '/clients');
      await ctx.page.getByRole('link', { name: 'Jordan Lee' }).waitFor();
    },
  },
  {
    patterns: ["the client's row shows the client's current email address"],
    run: async (ctx) => {
      const row = await ctx.page.locator('tr', { hasText: 'Jordan Lee' }).innerText();
      ctx.assert(row.includes(SEED_EMAIL), `Row lacks email: ${row}`);
    },
  },
  {
    patterns: ["the client's row shows that the client has no email address"],
    run: async (ctx) => {
      const row = await ctx.page.locator('tr', { hasText: 'Jordan Lee' }).innerText();
      ctx.assert(row.includes(NONE), `Row lacks "${NONE}": ${row}`);
    },
  },
];
