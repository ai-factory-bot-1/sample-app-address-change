/* eslint-disable -- generated code */
const ACTORS = {
  ADVISOR: { name: 'Alex Morgan', role: 'ADVISOR' },
  SP: { name: 'Priya Shah', role: 'SUPERVISING_PRINCIPAL' },
  TAX: { name: 'Taylor Kim', role: 'TAX_OPERATIONS' },
};
const ROLE_KEY = 'advisor-workstation.role';
const NY = { line1: '10 Broadway', city: 'New York', state: 'NY', postalCode: '10004' };
const fmt = (a) => `${a.line1}, ${a.city}, ${a.state} ${a.postalCode}`;

async function getView(ctx) {
  const r = await ctx.page.request.get(`${ctx.baseUrl}/api/clients/${ctx.clientId}`);
  return r.json();
}
async function post(ctx, path, body) {
  const r = await ctx.page.request.post(`${ctx.baseUrl}${path}`, { data: body });
  ctx.status = r.status();
  return r;
}
async function setup(ctx) {
  ctx.clientId = 'C-1001';
  const v = await getView(ctx);
  ctx.clientName = v.client.name;
  ctx.origAddress = v.client.effectiveAddress;
  ctx.origCount = v.addressChanges.length;
  ctx.proposed = NY;
}
async function propose(ctx) {
  await setup(ctx);
  const r = await post(ctx, `/api/clients/${ctx.clientId}/address-changes`, {
    actor: ACTORS.ADVISOR,
    proposedAddress: NY,
  });
  const v = await r.json();
  ctx.changeId = v.addressChanges[0].id;
}
async function principalApprove(ctx, actor = ACTORS.SP) {
  await post(ctx, `/api/address-changes/${ctx.changeId}/approve`, { actor });
}
async function toTax(ctx) {
  await propose(ctx);
  await principalApprove(ctx);
}
async function refuseApi(ctx) {
  await toTax(ctx);
  await post(ctx, `/api/address-changes/${ctx.changeId}/tax-refuse`, {
    actor: ACTORS.TAX,
    reason: 'Tax documents are incomplete',
  });
  ctx.reason = 'Tax documents are incomplete';
}
async function setRole(ctx, role) {
  await ctx.page.goto(ctx.baseUrl + '/clients');
  await ctx.page.evaluate(([k, v]) => window.localStorage.setItem(k, v), [ROLE_KEY, role]);
}
async function openClient(ctx, role) {
  await setRole(ctx, role);
  await ctx.page.goto(`${ctx.baseUrl}/clients/${ctx.clientId}`);
  await ctx.page.getByRole('heading', { name: ctx.clientName, exact: true }).waitFor();
}
async function openClients(ctx) {
  await ctx.page.goto(ctx.baseUrl + '/clients');
  await ctx.page.getByRole('heading', { name: 'Clients', exact: true }).waitFor();
  await ctx.page.getByText('Address changes to approve', { exact: true }).waitFor();
}
const article = (ctx) =>
  ctx.page.getByRole('article', { name: `Address change ${ctx.changeId}`, exact: true });
const mailing = (ctx) => ctx.page.getByRole('region', { name: 'Mailing address', exact: true });
const row = (ctx) =>
  ctx.page
    .getByRole('row')
    .filter({ has: ctx.page.getByRole('link', { name: ctx.clientName, exact: true }) });
async function approveCount(ctx) {
  const t = await ctx.page
    .locator('.stat')
    .filter({ has: ctx.page.getByText('Address changes to approve', { exact: true }) })
    .locator('.figure')
    .innerText();
  return Number(t);
}
async function uiRefuse(ctx, reason) {
  await openClient(ctx, 'TAX_OPERATIONS');
  await article(ctx).getByLabel('Reason for refusing', { exact: true }).fill(reason);
  await article(ctx).getByRole('button', { name: 'Refuse address change', exact: true }).click();
  await article(ctx).getByText('Tax Operations refused this change').waitFor();
}
async function expectStatus(ctx, status, msg) {
  const v = await getView(ctx);
  const c = v.addressChanges.find((x) => x.id === ctx.changeId);
  ctx.assert(c && c.status === status, msg);
}
async function expectAddressUnchanged(ctx) {
  const v = await getView(ctx);
  ctx.assert(
    JSON.stringify(v.client.effectiveAddress) === JSON.stringify(ctx.origAddress),
    "the client's current address changed",
  );
}
async function historyCheck(ctx, action, role, extra) {
  const h = article(ctx).getByRole('region', { name: 'History', exact: true });
  const items = h.getByRole('listitem');
  const entry = items.filter({ has: ctx.page.getByText(action, { exact: true }) });
  await entry.first().waitFor();
  const text = await entry.first().innerText();
  ctx.assert(text.includes(role), `history entry lacks the role ${role}`);
  ctx.assert(/[A-Z][a-z]+ [A-Z][a-z]+ ·/.test(text), 'history entry lacks the person name');
  ctx.assert(
    (await entry.first().locator('time').innerText()).trim().length > 0,
    'history entry lacks a time',
  );
  if (extra) ctx.assert(text.includes(extra), `history entry lacks "${extra}"`);
  for (const earlier of ['Address change requested', 'Sent for approval']) {
    ctx.assert(
      (await items.filter({ has: ctx.page.getByText(earlier, { exact: true }) }).count()) > 0,
      `earlier entry "${earlier}" missing`,
    );
  }
}
const taxStep = (ctx) =>
  article(ctx)
    .getByRole('listitem')
    .filter({ has: ctx.page.getByText('Tax Operations approval', { exact: true }) });
async function cardAs(ctx, role) {
  await openClient(ctx, role);
  await article(ctx).waitFor();
}
async function searchFor(ctx) {
  await ctx.page.goto(ctx.baseUrl + '/clients');
  await ctx.page.getByRole('button', { name: /^Search/ }).click();
  await ctx.page
    .getByRole('combobox', { name: 'Search clients and applications', exact: true })
    .fill(ctx.clientName);
  const opt = ctx.page.getByRole('option').filter({ hasText: ctx.clientName });
  await opt.first().waitFor();
  return opt;
}
const refuseBtn = (ctx) =>
  article(ctx).getByRole('button', { name: 'Refuse address change', exact: true });
const reasonField = (ctx) => article(ctx).getByLabel('Reason for refusing', { exact: true });
async function reasonMessage(ctx) {
  const msg = article(ctx)
    .locator('.field')
    .filter({ has: ctx.page.getByLabel('Reason for refusing', { exact: true }) })
    .locator('.field-error');
  await msg.waitFor();
  ctx.assert((await msg.innerText()).trim().length > 0, 'no message next to the reason field');
}

export default [
  {
    patterns: ['a client with a current mailing address exists'],
    run: async (ctx) => setup(ctx),
  },
  {
    patterns: ['a Tax Operations actor posts an address change for the client through the API'],
    run: async (ctx) => {
      await post(ctx, `/api/clients/${ctx.clientId}/address-changes`, {
        actor: ACTORS.TAX,
        proposedAddress: NY,
      });
    },
  },
  {
    patterns: ['the API refuses the request'],
    run: async (ctx) => {
      ctx.assert(
        ctx.status >= 400 && ctx.status < 500,
        `the API answered ${ctx.status} instead of refusing`,
      );
    },
  },
  {
    patterns: ["the client's address changes are unchanged"],
    run: async (ctx) => {
      const v = await getView(ctx);
      ctx.assert(v.addressChanges.length === ctx.origCount, 'the client has new address changes');
      await expectAddressUnchanged(ctx);
    },
  },
  {
    patterns: ['a client has a state change waiting for Supervising Principal approval'],
    run: async (ctx) => propose(ctx),
  },
  {
    patterns: ['a Tax Operations actor posts approval of that change through the API'],
    run: async (ctx) => {
      await post(ctx, `/api/address-changes/${ctx.changeId}/approve`, { actor: ACTORS.TAX });
    },
  },
  {
    patterns: ['the change is still waiting for Supervising Principal approval'],
    run: async (ctx) =>
      expectStatus(
        ctx,
        'PENDING_PRINCIPAL_APPROVAL',
        'the change is no longer waiting for Supervising Principal approval',
      ),
  },
  {
    patterns: ["the client's current address is unchanged"],
    run: async (ctx) => expectAddressUnchanged(ctx),
  },
  {
    patterns: [
      'a Tax Operations actor posts tax approval of that change through the API',
      'a Tax Operations actor posts tax approval of the change through the API',
    ],
    run: async (ctx) => {
      await post(ctx, `/api/address-changes/${ctx.changeId}/tax-approve`, { actor: ACTORS.TAX });
    },
  },
  {
    patterns: [
      'a Tax Operations actor posts a tax refusal of that change with a reason through the API',
      'a Tax Operations actor posts a tax refusal of the change with a reason through the API',
    ],
    run: async (ctx) => {
      await post(ctx, `/api/address-changes/${ctx.changeId}/tax-refuse`, {
        actor: ACTORS.TAX,
        reason: 'Not acceptable',
      });
    },
  },
  {
    patterns: ['a Supervising Principal approves the change'],
    run: async (ctx) => {
      await openClient(ctx, 'SUPERVISING_PRINCIPAL');
      await article(ctx)
        .getByRole('button', { name: 'Approve address change', exact: true })
        .click();
      await article(ctx).getByText('Waiting for Tax Operations').waitFor();
    },
  },
  {
    patterns: ["the client's current mailing address is unchanged"],
    run: async (ctx) => {
      await ctx.page.goto(`${ctx.baseUrl}/clients/${ctx.clientId}`);
      const text = await mailing(ctx).getByTestId('effective-address').innerText();
      ctx.assert(text.trim() === fmt(ctx.origAddress), 'the mailing address shown changed');
    },
  },
  {
    patterns: ['the change is shown as waiting for Tax Operations'],
    run: async (ctx) => {
      const a = article(ctx);
      await a.waitFor();
      ctx.assert(
        (await a.locator('.badge').innerText()).includes('Awaiting approval'),
        'the change is not shown as awaiting approval',
      );
      const caption = await taxStep(ctx).locator('.step-caption').innerText();
      ctx.assert(
        caption.includes('Tax Operations'),
        'the Tax Operations step is not shown as waiting',
      );
      ctx.assert(
        (await taxStep(ctx).getAttribute('aria-current')) === 'step',
        'the Tax Operations step is not the current step',
      );
    },
  },
  {
    patterns: [
      "the change history shows the Supervising Principal approval with the person's name, role and time and the earlier entries are still shown",
    ],
    run: async (ctx) => historyCheck(ctx, 'Approved', 'Supervising Principal'),
  },
  {
    patterns: ['a client has a state change waiting for Tax Operations'],
    run: async (ctx) => toTax(ctx),
  },
  {
    patterns: ["a Tax Operations user opens the client's change card"],
    run: async (ctx) => cardAs(ctx, 'TAX_OPERATIONS'),
  },
  {
    patterns: ['the Tax Operations step is captioned Needs you'],
    run: async (ctx) => {
      const c = await taxStep(ctx).locator('.step-caption').innerText();
      ctx.assert(c.trim() === 'Needs you', `the caption is "${c}"`);
    },
  },
  {
    patterns: [
      'the mailing address card says the change is waiting for approval and the current address stays in effect until then',
    ],
    run: async (ctx) => {
      const t = (await mailing(ctx).innerText()).toLowerCase();
      ctx.assert(
        t.includes('waiting for approval'),
        'the card does not say the change is waiting for approval',
      );
      ctx.assert(
        t.includes('stays in effect'),
        'the card does not say the address stays in effect',
      );
    },
  },
  {
    patterns: ["an Advisor opens the client's change card"],
    run: async (ctx) => cardAs(ctx, 'ADVISOR'),
  },
  {
    patterns: ['the Tax Operations step is captioned Waiting for Tax Operations'],
    run: async (ctx) => {
      const c = await taxStep(ctx).locator('.step-caption').innerText();
      ctx.assert(c.trim() === 'Waiting for Tax Operations', `the caption is "${c}"`);
    },
  },
  {
    patterns: ['the user opens the clients page'],
    run: async (ctx) => openClients(ctx),
  },
  {
    patterns: ["the client's row shows Awaiting approval"],
    run: async (ctx) => {
      const n = await row(ctx).locator('.badge').filter({ hasText: 'Awaiting approval' }).count();
      ctx.assert(n === 1, 'the row does not show Awaiting approval');
    },
  },
  {
    patterns: ["the client's row is shown as needing a person"],
    run: async (ctx) => {
      const cls = await row(ctx).getAttribute('class');
      ctx.assert(
        cls.split(/\s+/).includes('needs-person'),
        'the row is not marked as needing a person',
      );
    },
  },
  {
    patterns: ['the user presses To approve'],
    run: async (ctx) => {
      await ctx.page
        .getByRole('group', { name: 'Show', exact: true })
        .getByRole('button', { name: /^To approve/ })
        .click();
    },
  },
  {
    patterns: ['the client is shown in the filtered list'],
    run: async (ctx) => {
      ctx.assert((await row(ctx).count()) === 1, 'the client is not in the filtered list');
    },
  },
  {
    patterns: ['the clients page is shown with the address changes to approve count shown'],
    run: async (ctx) => {
      await openClients(ctx);
      ctx.baseline = await approveCount(ctx);
    },
  },
  {
    patterns: [
      'a Supervising Principal approves the change and the user opens the clients page again',
    ],
    run: async (ctx) => {
      await openClient(ctx, 'SUPERVISING_PRINCIPAL');
      await article(ctx)
        .getByRole('button', { name: 'Approve address change', exact: true })
        .click();
      await article(ctx).getByText('Waiting for Tax Operations').waitFor();
      await openClients(ctx);
    },
  },
  {
    patterns: ['the address changes to approve count is the same as before the approval'],
    run: async (ctx) => {
      const n = await approveCount(ctx);
      ctx.assert(n === ctx.baseline, `count is ${n}, was ${ctx.baseline}`);
    },
  },
  {
    patterns: ["the user opens search and types the client's name"],
    run: async (ctx) => {
      await searchFor(ctx);
    },
  },
  {
    patterns: ['the client result shows an orange dot for waiting for someone'],
    run: async (ctx) => {
      const opt = ctx.page.getByRole('option').filter({ hasText: ctx.clientName });
      ctx.assert((await opt.locator('i.dot').count()) === 1, 'no orange dot on the client result');
    },
  },
  {
    patterns: ['an Advisor posts another address change for the client through the API'],
    run: async (ctx) => {
      await post(ctx, `/api/clients/${ctx.clientId}/address-changes`, {
        actor: ACTORS.ADVISOR,
        proposedAddress: { line1: '5 Main St', city: 'Boston', state: 'MA', postalCode: '02108' },
      });
    },
  },
  {
    patterns: [
      'the original change is still waiting for Tax Operations',
      'the change is still waiting for Tax Operations',
    ],
    run: async (ctx) =>
      expectStatus(
        ctx,
        'PENDING_TAX_APPROVAL',
        'the change is no longer waiting for Tax Operations',
      ),
  },
  {
    patterns: ["an Advisor opens the client's page"],
    run: async (ctx) => openClient(ctx, 'ADVISOR'),
  },
  {
    patterns: ['the change form is replaced by a note saying the change is waiting for approval'],
    run: async (ctx) => {
      const sec = ctx.page.getByRole('region', { name: 'Change mailing address', exact: true });
      ctx.assert(
        (await sec.getByRole('button', { name: 'Submit address change', exact: true }).count()) ===
          0,
        'the form is still shown',
      );
      ctx.assert(
        (await sec.innerText()).toLowerCase().includes('waiting for approval'),
        'no waiting note',
      );
    },
  },
  {
    patterns: ['the mailing address card says the address stays in effect until then'],
    run: async (ctx) => {
      ctx.assert(
        (await mailing(ctx).innerText()).toLowerCase().includes('stays in effect until then'),
        'the card does not say the address stays in effect',
      );
    },
  },
  {
    patterns: ['a Tax Operations user uses the tax approval action on the change card'],
    run: async (ctx) => {
      await openClient(ctx, 'TAX_OPERATIONS');
      await article(ctx).getByRole('button', { name: 'Approve for tax', exact: true }).click();
      await ctx.page.locator('.notice-success').waitFor();
    },
  },
  {
    patterns: ['the mailing address card shows the proposed address as the effective address'],
    run: async (ctx) => {
      const t = await mailing(ctx).getByTestId('effective-address').innerText();
      ctx.assert(t.trim() === fmt(ctx.proposed), `the effective address is "${t}"`);
    },
  },
  {
    patterns: ['the page confirms the new address is effective'],
    run: async (ctx) => {
      const t = await ctx.page.locator('.notice-success').innerText();
      ctx.assert(/effective/i.test(t), 'no confirmation that the address is effective');
    },
  },
  {
    patterns: [
      "the change history shows the Tax Operations approval with the person's name, role and time and the earlier entries are still shown",
    ],
    run: async (ctx) => historyCheck(ctx, 'Tax approved', 'Tax Operations'),
  },
  {
    patterns: ['an Advisor posts tax approval of the change through the API'],
    run: async (ctx) => {
      await post(ctx, `/api/address-changes/${ctx.changeId}/tax-approve`, {
        actor: ACTORS.ADVISOR,
      });
    },
  },
  {
    patterns: [
      'a client has a state change waiting for Tax Operations that was approved for the Supervising Principal step by an actor with a given name',
    ],
    run: async (ctx) => {
      await propose(ctx);
      await principalApprove(ctx, ACTORS.SP);
      ctx.approverName = ACTORS.SP.name;
    },
  },
  {
    patterns: [
      'a Tax Operations actor with the same name posts tax approval of the change through the API',
    ],
    run: async (ctx) => {
      await post(ctx, `/api/address-changes/${ctx.changeId}/tax-approve`, {
        actor: { name: ctx.approverName, role: 'TAX_OPERATIONS' },
      });
    },
  },
  {
    patterns: [
      'a Tax Operations user uses the tax refusal action on the change card without entering a reason',
    ],
    run: async (ctx) => {
      await openClient(ctx, 'TAX_OPERATIONS');
      await refuseBtn(ctx).click();
    },
  },
  {
    patterns: ['a message about the reason is shown next to the reason field'],
    run: async (ctx) => reasonMessage(ctx),
  },
  {
    patterns: [
      'a Tax Operations user uses the tax refusal action on the change card with a reason longer than 200 characters',
    ],
    run: async (ctx) => {
      await openClient(ctx, 'TAX_OPERATIONS');
      await reasonField(ctx).fill('x'.repeat(201));
      await refuseBtn(ctx).click();
    },
  },
  {
    patterns: ['a Tax Operations user refuses the change with a reason'],
    run: async (ctx) => {
      ctx.reason = 'Tax documents are incomplete';
      await uiRefuse(ctx, ctx.reason);
    },
  },
  {
    patterns: ['the change is not shown as waiting for approval'],
    run: async (ctx) => {
      const a = article(ctx);
      ctx.assert(
        (await a.locator('.badge').filter({ hasText: 'Awaiting approval' }).count()) === 0,
        'the change badge says awaiting approval',
      );
      ctx.assert(
        !(await a.getAttribute('class')).split(/\s+/).includes('needs-person'),
        'the change card is marked as needing a person',
      );
      ctx.assert(
        (await a.getByRole('button', { name: 'Refuse address change', exact: true }).count()) === 0,
        'the refuse action is still offered',
      );
    },
  },
  {
    patterns: [
      "the change history shows the refusal with the person's name, role, time and reason and the earlier entries are still shown",
    ],
    run: async (ctx) => historyCheck(ctx, 'Refused', 'Tax Operations', ctx.reason),
  },
  {
    patterns: ['the refusal is shown together with the state change and its flagged tax documents'],
    run: async (ctx) => {
      const a = article(ctx);
      ctx.assert(
        (await a.getByRole('heading', { name: 'Move to another state', exact: true }).count()) ===
          1,
        'the state change is not shown',
      );
      ctx.assert(
        (await a.locator('.doc-list li').count()) === 2,
        'the flagged tax documents are not shown',
      );
      ctx.assert(
        (await a.getByText('Tax Operations refused this change').count()) === 1,
        'the refusal is not shown',
      );
    },
  },
  {
    patterns: ['an Advisor posts a tax refusal of the change with a reason through the API'],
    run: async (ctx) => {
      await post(ctx, `/api/address-changes/${ctx.changeId}/tax-refuse`, {
        actor: ACTORS.ADVISOR,
        reason: 'Not acceptable',
      });
    },
  },
  {
    patterns: [
      'a client has a state change refused by Tax Operations with a stated reason',
      'a client has a state change refused by Tax Operations',
    ],
    run: async (ctx) => refuseApi(ctx),
  },
  {
    patterns: ['the card shows that Tax Operations refused the change and shows the reason given'],
    run: async (ctx) => {
      const t = await article(ctx).locator('.notice-error').innerText();
      ctx.assert(
        t.includes('Tax Operations refused'),
        'the card does not say Tax Operations refused',
      );
      ctx.assert(t.includes(ctx.reason), 'the card does not show the reason');
    },
  },
  {
    patterns: ['the change history shows the refusal and the reason given'],
    run: async (ctx) => {
      const e = article(ctx)
        .getByRole('region', { name: 'History', exact: true })
        .getByRole('listitem')
        .filter({ has: ctx.page.getByText('Refused', { exact: true }) });
      const t = await e.first().innerText();
      ctx.assert(t.includes(ctx.reason), 'the history does not show the reason');
    },
  },
  {
    patterns: ["the client's row does not show Awaiting approval"],
    run: async (ctx) => {
      ctx.assert((await row(ctx).count()) === 1, "the client's row is not shown");
      ctx.assert(
        (await row(ctx).locator('.badge').filter({ hasText: 'Awaiting approval' }).count()) === 0,
        'the row shows Awaiting approval',
      );
    },
  },
  {
    patterns: ['the client is not shown in the filtered list'],
    run: async (ctx) => {
      ctx.assert((await row(ctx).count()) === 0, 'the client is in the filtered list');
    },
  },
  {
    patterns: ["the user opens the client's page"],
    run: async (ctx) => {
      await ctx.page.goto(`${ctx.baseUrl}/clients/${ctx.clientId}`);
      await mailing(ctx).waitFor();
    },
  },
  {
    patterns: ['the mailing address card does not say a change is waiting for approval'],
    run: async (ctx) => {
      await article(ctx).waitFor();
      ctx.assert(
        (await mailing(ctx).locator('.pending-note').count()) === 0,
        'the card says a change is waiting for approval',
      );
    },
  },
  {
    patterns: ['the client result shows no orange dot for waiting for someone'],
    run: async (ctx) => {
      const opt = ctx.page.getByRole('option').filter({ hasText: ctx.clientName });
      ctx.assert((await opt.count()) === 1, 'the client result is not shown');
      ctx.assert((await opt.locator('i.dot').count()) === 0, 'the client result shows a dot');
    },
  },
  {
    patterns: [
      'a Tax Operations user refuses the change with a reason and the user opens the clients page again',
    ],
    run: async (ctx) => {
      await uiRefuse(ctx, 'Tax documents are incomplete');
      await openClients(ctx);
    },
  },
  {
    patterns: ['the address changes to approve count is lower by one than before the refusal'],
    run: async (ctx) => {
      const n = await approveCount(ctx);
      ctx.assert(n === ctx.baseline - 1, `count is ${n}, was ${ctx.baseline}`);
    },
  },
  {
    patterns: ['an Advisor submits a fresh valid same-state address change for the client'],
    run: async (ctx) => {
      await openClient(ctx, 'ADVISOR');
      ctx.fresh = {
        line1: '77 Witherspoon Street',
        city: 'Princeton',
        state: 'NJ',
        postalCode: '08540',
      };
      const f = ctx.page.getByRole('region', { name: 'Change mailing address', exact: true });
      await f.getByLabel('Street address', { exact: true }).fill(ctx.fresh.line1);
      await f.getByLabel('City', { exact: true }).fill(ctx.fresh.city);
      await f.getByLabel('State', { exact: true }).selectOption(ctx.fresh.state);
      await f.getByLabel('ZIP code', { exact: true }).fill(ctx.fresh.postalCode);
      await f.getByRole('button', { name: 'Submit address change', exact: true }).click();
      await ctx.page.locator('.notice-success').waitFor();
    },
  },
  {
    patterns: ['the fresh change is accepted and shown as effective'],
    run: async (ctx) => {
      const v = await getView(ctx);
      const c = v.addressChanges[0];
      ctx.assert(
        c.id !== ctx.changeId && c.status === 'EFFECTIVE',
        'the fresh change is not effective',
      );
      const card = ctx.page.getByRole('article', { name: `Address change ${c.id}`, exact: true });
      ctx.assert(
        (await card.locator('.badge').innerText()).includes('Effective'),
        'the fresh change is not shown as effective',
      );
    },
  },
  {
    patterns: ["the client's mailing address shows the fresh address"],
    run: async (ctx) => {
      const t = await mailing(ctx).getByTestId('effective-address').innerText();
      ctx.assert(t.trim() === fmt(ctx.fresh), `the mailing address is "${t}"`);
    },
  },
  {
    patterns: ['the refused change and its reason are still shown in the history'],
    run: async (ctx) => {
      const a = article(ctx);
      ctx.assert(
        (await a.locator('.badge').innerText()).includes('Refused'),
        'the refused change is not shown',
      );
      ctx.assert((await a.innerText()).includes(ctx.reason), 'the refusal reason is not shown');
    },
  },
];
