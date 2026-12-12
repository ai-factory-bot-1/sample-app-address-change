/* eslint-disable -- generated code */
const ROLE_KEYS = {
  Advisor: 'ADVISOR',
  'Supervising Principal': 'SUPERVISING_PRINCIPAL',
  Operations: 'OPERATIONS',
  'Tax Operations': 'TAX_OPERATIONS',
};
const USERS = {
  ADVISOR: { name: 'Alex Morgan', role: 'ADVISOR' },
  SUPERVISING_PRINCIPAL: { name: 'Priya Shah', role: 'SUPERVISING_PRINCIPAL' },
  OPERATIONS: { name: 'Sam Rivera', role: 'OPERATIONS' },
  TAX_OPERATIONS: { name: 'Taylor Brooks', role: 'TAX_OPERATIONS' },
};
const CLIENT_IDS = ['C-1001', 'C-1002', 'C-1003', 'C-1004'];
const NY = { line1: '100 Broadway', city: 'New York', state: 'NY', postalCode: '10005' };
const SAME_STATE = {
  line1: '7 Witherspoon Street',
  city: 'Princeton',
  state: 'NJ',
  postalCode: '08542',
};
const REASON = 'Residency documents are missing.';

async function api(ctx, method, path, body) {
  const res = await ctx.page.request.fetch(ctx.baseUrl + '/api' + path, {
    method,
    data: body,
    headers: body ? { 'content-type': 'application/json' } : undefined,
  });
  let json = null;
  try {
    json = await res.json();
  } catch {}
  return { status: res.status(), body: json };
}

async function getView(ctx) {
  const r = await api(ctx, 'GET', `/clients/${ctx.clientId}`);
  ctx.assert(r.status === 200, 'Could not load the client');
  return r.body;
}
async function getChange(ctx, id = ctx.changeId) {
  const view = await getView(ctx);
  const change = view.addressChanges.find((c) => c.id === id);
  ctx.assert(change, `Address change ${id} not found`);
  return change;
}

function pickClient(ctx) {
  ctx.used = ctx.used || [];
  const id = CLIENT_IDS.find((c) => !ctx.used.includes(c));
  ctx.used.push(id);
  ctx.clientId = id;
  return id;
}

async function act(ctx, path, role, extra = {}) {
  return api(ctx, 'POST', path, { actor: USERS[role], ...extra });
}

// Creates a client with a move to another state, in the given stage.
async function setup(ctx, stage) {
  const id = pickClient(ctx);
  const before = (await getView(ctx)).client;
  ctx.original = before.effectiveAddress;
  const proposed = before.effectiveAddress.state === 'NY' ? { ...NY, state: 'CA' } : NY;
  ctx.proposed = proposed;
  const r = await act(ctx, `/clients/${id}/address-changes`, 'ADVISOR', {
    proposedAddress: proposed,
  });
  ctx.assert(r.status === 201, 'Could not create the change: ' + JSON.stringify(r.body));
  ctx.changeId = r.body.addressChanges[0].id;
  if (stage !== 'principal') {
    const a = await act(ctx, `/address-changes/${ctx.changeId}/approve`, 'SUPERVISING_PRINCIPAL');
    ctx.assert(a.status === 200, 'Principal approval failed');
  }
  if (stage === 'effective-both') {
    const a = await act(ctx, `/address-changes/${ctx.changeId}/approve`, 'TAX_OPERATIONS');
    ctx.assert(a.status === 200, 'Tax approval failed');
  }
  if (stage === 'refused') {
    const a = await act(ctx, `/address-changes/${ctx.changeId}/refuse`, 'TAX_OPERATIONS', {
      reason: REASON,
    });
    ctx.assert(a.status === 200, 'Refusal failed');
    ctx.reason = REASON;
  }
  ctx.baseline = (await getChange(ctx)).history;
}

async function setRole(ctx, role) {
  ctx.role = role;
  await ctx.page.goto(ctx.baseUrl + '/clients');
  await ctx.page.evaluate((r) => window.localStorage.setItem('advisor-workstation.role', r), role);
}
async function openClient(ctx, role = ctx.role || 'ADVISOR') {
  await setRole(ctx, role);
  await ctx.page.goto(`${ctx.baseUrl}/clients/${ctx.clientId}`);
  await ctx.page.getByRole('heading', { level: 1 }).waitFor();
  await ctx.page.getByRole('region', { name: 'Address changes' }).waitFor();
}
async function openList(ctx, role = ctx.role || 'ADVISOR') {
  await setRole(ctx, role);
  await ctx.page.goto(ctx.baseUrl + '/clients');
  await ctx.page.getByRole('table').waitFor();
}
function card(ctx) {
  return ctx.page.getByRole('article', { name: `Address change ${ctx.changeId}` });
}
async function clientName(ctx) {
  return (await getView(ctx)).client.name;
}
function row(ctx, name) {
  return ctx.page.getByRole('row').filter({ hasText: name });
}
function stat(ctx, label) {
  return ctx.page.locator('.summary .stat').filter({ hasText: label });
}

async function uiApprove(ctx, role) {
  await openClient(ctx, role);
  await card(ctx).getByRole('button', { name: 'Approve address change' }).click();
  await ctx.page.locator('.notice').first().waitFor();
  ctx.notice = await ctx.page.locator('.notice').first().innerText();
}
async function uiRefuse(ctx, reason) {
  ctx.reason = reason;
  await openClient(ctx, 'TAX_OPERATIONS');
  await card(ctx).getByLabel('Reason for refusal').fill(reason);
  await card(ctx).getByRole('button', { name: 'Refuse address change' }).click();
  await ctx.page.waitForTimeout(500);
}
async function tryApprove(ctx, role) {
  ctx.res = await act(ctx, `/address-changes/${ctx.changeId}/approve`, role);
}
async function tryRefuse(ctx, role) {
  ctx.res = await act(ctx, `/address-changes/${ctx.changeId}/refuse`, role, { reason: REASON });
}
async function expectStatus(ctx, status) {
  const change = await getChange(ctx);
  ctx.assert(
    change.status === status,
    `Expected change status ${status} but it is ${change.status}`,
  );
}
async function expectAddressUnchanged(ctx) {
  const { client } = await getView(ctx);
  ctx.assert(
    JSON.stringify(client.effectiveAddress) === JSON.stringify(ctx.original),
    'The effective address changed: ' + JSON.stringify(client.effectiveAddress),
  );
  const shown = await ctx.page.getByTestId('effective-address').count();
  if (shown) {
    const text = await ctx.page.getByTestId('effective-address').innerText();
    ctx.assert(text.includes(ctx.original.line1), 'The page does not show the current address');
  }
}
async function expectEarlierUnchanged(ctx) {
  const change = await getChange(ctx);
  ctx.baseline.forEach((e, i) =>
    ctx.assert(
      JSON.stringify(change.history[i]) === JSON.stringify(e),
      `History entry ${i + 1} was changed`,
    ),
  );
}

const withRoles = (fmt, roles) => roles.map((r) => fmt(r));

export default [
  // ---- Givens
  {
    patterns: ['a client with a move to another state waiting for Supervising Principal approval'],
    run: (ctx) => setup(ctx, 'principal'),
  },
  {
    patterns: [
      'a client with a move to another state approved by a Supervising Principal and waiting for Tax Operations approval',
      'a client with a move to another state waiting for Tax Operations approval',
    ],
    run: (ctx) => setup(ctx, 'tax'),
  },
  {
    patterns: [
      'a client with a move to another state approved by a Supervising Principal and by Tax Operations',
    ],
    run: (ctx) => setup(ctx, 'effective-both'),
  },
  {
    patterns: ['a client with a move to another state refused by Tax Operations'],
    run: (ctx) => setup(ctx, 'refused'),
  },
  {
    patterns: ['a client with an address change that is already effective'],
    run: async (ctx) => {
      const id = pickClient(ctx);
      const before = (await getView(ctx)).client;
      ctx.original = before.effectiveAddress;
      const r = await act(ctx, `/clients/${id}/address-changes`, 'ADVISOR', {
        proposedAddress: { ...before.effectiveAddress, line1: '9 Elm Street' },
      });
      ctx.assert(
        r.status === 201 && r.body.addressChanges[0].status === 'EFFECTIVE',
        'Could not create an effective change',
      );
      ctx.changeId = r.body.addressChanges[0].id;
    },
  },
  {
    patterns: ['a client with an address change refused by Tax Operations'],
    run: (ctx) => setup(ctx, 'refused'),
  },
  {
    patterns: ['a client'],
    run: async (ctx) => {
      pickClient(ctx);
      ctx.original = (await getView(ctx)).client.effectiveAddress;
    },
  },
  {
    patterns: ['an Advisor user on a client page'],
    run: async (ctx) => {
      pickClient(ctx);
      ctx.original = (await getView(ctx)).client.effectiveAddress;
      await setRole(ctx, 'ADVISOR');
      await ctx.page.goto(`${ctx.baseUrl}/clients/${ctx.clientId}`);
      await ctx.page.getByLabel('Street address').waitFor();
    },
  },
  {
    patterns: ['the app is open on any page'],
    run: async (ctx) => {
      await ctx.page.goto(ctx.baseUrl + '/clients');
      await ctx.page.getByLabel('Acting as').waitFor();
    },
  },
  {
    patterns: ['the Tax Operations role is selected in the Acting as picker'],
    run: async (ctx) => {
      await ctx.page.goto(ctx.baseUrl + '/clients');
      await ctx.page.getByLabel('Acting as').selectOption({ label: 'Tax Operations' });
    },
  },

  // ---- Whens (UI approvals)
  {
    patterns: ['a Supervising Principal user approves the change'],
    run: (ctx) => uiApprove(ctx, 'SUPERVISING_PRINCIPAL'),
  },
  {
    patterns: [
      'a Tax Operations user approves the change',
      'a Tax Operations user then approves the change',
    ],
    run: (ctx) => uiApprove(ctx, 'TAX_OPERATIONS'),
  },
  {
    patterns: ['a Tax Operations user refuses the change with a reason'],
    run: (ctx) => uiRefuse(ctx, REASON),
  },
  {
    patterns: ['a Tax Operations user tries to refuse the change with an empty reason'],
    run: (ctx) => uiRefuse(ctx, ''),
  },
  {
    patterns: [
      'a Tax Operations user tries to refuse the change with a reason over 200 characters',
    ],
    run: (ctx) => uiRefuse(ctx, 'x'.repeat(201)),
  },
  // ---- Whens (API attempts)
  {
    patterns: ['the same person acting as Tax Operations tries to approve the change'],
    run: async (ctx) => {
      ctx.res = await api(ctx, 'POST', `/address-changes/${ctx.changeId}/approve`, {
        actor: { name: USERS.SUPERVISING_PRINCIPAL.name, role: 'TAX_OPERATIONS' },
      });
    },
  },
  {
    patterns: ['a Tax Operations user tries to give the first approval'],
    run: (ctx) => tryApprove(ctx, 'TAX_OPERATIONS'),
  },
  {
    patterns: ['an Advisor user tries to approve the change'],
    run: (ctx) => tryApprove(ctx, 'ADVISOR'),
  },
  {
    patterns: [
      'a Tax Operations user tries to approve the change',
      'a Tax Operations user tries to approve the refused change',
    ],
    run: (ctx) => tryApprove(ctx, 'TAX_OPERATIONS'),
  },
  {
    patterns: ['a Supervising Principal user tries to refuse the change'],
    run: (ctx) => tryRefuse(ctx, 'SUPERVISING_PRINCIPAL'),
  },
  {
    patterns: ['a Tax Operations user tries to refuse the change'],
    run: (ctx) => tryRefuse(ctx, 'TAX_OPERATIONS'),
  },
  {
    patterns: ['an Advisor user sends a fresh address change for that client'],
    run: async (ctx) => {
      ctx.res = await act(ctx, `/clients/${ctx.clientId}/address-changes`, 'ADVISOR', {
        proposedAddress: {
          line1: '5 Walnut Street',
          city: 'Philadelphia',
          state: 'PA',
          postalCode: '19106',
        },
      });
    },
  },
  // ---- Whens (UI navigation)
  {
    patterns: ['a Tax Operations user opens the client page'],
    run: (ctx) => openClient(ctx, 'TAX_OPERATIONS'),
  },
  {
    patterns: ['an Advisor user opens the client page'],
    run: (ctx) => openClient(ctx, 'ADVISOR'),
  },
  { patterns: ['a user opens the client page'], run: (ctx) => openClient(ctx, 'ADVISOR') },
  { patterns: ['a user opens the client list'], run: (ctx) => openList(ctx, 'ADVISOR') },
  {
    patterns: ['a Tax Operations user opens the client list'],
    run: (ctx) => openList(ctx, 'TAX_OPERATIONS'),
  },
  { patterns: ['an Advisor user opens the client list'], run: (ctx) => openList(ctx, 'ADVISOR') },
  {
    patterns: ['the user turns on the To approve filter'],
    run: async (ctx) => {
      await ctx.page.getByRole('button', { name: /^To approve/ }).click();
    },
  },
  {
    patterns: ['a user opens the search palette and searches for the client'],
    run: async (ctx) => {
      await setRole(ctx, 'ADVISOR');
      await ctx.page.goto(ctx.baseUrl + '/clients');
      ctx.name = await clientName(ctx);
      await ctx.page.getByRole('button', { name: /Search/ }).click();
      await ctx.page
        .getByRole('combobox', { name: 'Search clients and applications' })
        .fill(ctx.name);
      await ctx.page.getByRole('option', { name: new RegExp(ctx.name) }).waitFor();
    },
  },
  {
    patterns: ['the user turns on the waiting filter in search'],
    run: async (ctx) => {
      const dialog = ctx.page.getByRole('dialog', { name: 'Search' });
      const control = dialog
        .getByRole('button', { name: /waiting|awaiting|approv/i })
        .or(dialog.getByRole('checkbox', { name: /waiting|awaiting|approv/i }))
        .or(dialog.getByRole('switch', { name: /waiting|awaiting|approv/i }))
        .or(dialog.getByRole('radio', { name: /waiting|awaiting|approv/i }))
        .or(dialog.getByRole('tab', { name: /waiting|awaiting|approv/i }));
      ctx.assert((await control.count()) > 0, 'The search dialog has no waiting filter control');
      await control.first().click({ timeout: 3000 });
    },
  },
  {
    patterns: ["the advisor chooses a state different from the client's current state"],
    run: async (ctx) => {
      const current = ctx.original.state;
      await ctx.page.getByLabel('State').selectOption(current === 'NY' ? 'CA' : 'NY');
    },
  },
  {
    patterns: ['the advisor submits a move to another state'],
    run: async (ctx) => {
      await fillForm(ctx, NY);
      await ctx.page.getByRole('button', { name: 'Submit address change' }).click();
      await ctx.page.locator('.notice').first().waitFor();
    },
  },
  {
    patterns: ['an Advisor user submits a valid address change in the same state'],
    run: async (ctx) => {
      await setRole(ctx, 'ADVISOR');
      await ctx.page.goto(`${ctx.baseUrl}/clients/${ctx.clientId}`);
      await fillForm(ctx, SAME_STATE);
      await ctx.page.getByRole('button', { name: 'Submit address change' }).click();
      await ctx.page.locator('.notice').first().waitFor();
    },
  },
  {
    patterns: ['a user looks at the Acting as picker in the top bar'],
    run: async (ctx) => {
      await ctx.page.getByLabel('Acting as').waitFor();
    },
  },
  {
    patterns: ['the top bar is shown'],
    run: async (ctx) => {
      await ctx.page.locator('.topbar').waitFor();
    },
  },

  // ---- Thens
  {
    patterns: [
      'the change waits for Tax Operations approval',
      'the change still waits for Tax Operations approval',
    ],
    run: (ctx) => expectStatus(ctx, 'PENDING_TAX_APPROVAL'),
  },
  {
    patterns: ['the change still waits for Supervising Principal approval'],
    run: (ctx) => expectStatus(ctx, 'PENDING_PRINCIPAL_APPROVAL'),
  },
  {
    patterns: ["the client's effective address stays the current address"],
    run: expectAddressUnchanged,
  },
  {
    patterns: ['the two flagged tax documents stay listed on the change'],
    run: async (ctx) => {
      const change = await getChange(ctx);
      ctx.assert(change.flaggedDocuments.length === 2, 'Expected two flagged documents');
      await openClient(ctx, ctx.role || 'ADVISOR');
      for (const doc of change.flaggedDocuments) {
        await ctx.assert(
          (await card(ctx).getByText(doc).count()) > 0,
          `Document ${doc} is not listed on the change`,
        );
      }
    },
  },
  {
    patterns: ['the proposed address takes effect'],
    run: async (ctx) => {
      await expectStatus(ctx, 'EFFECTIVE');
    },
  },
  {
    patterns: ["the client's effective address is updated to the proposed address"],
    run: async (ctx) => {
      const { client } = await getView(ctx);
      ctx.assert(
        JSON.stringify(client.effectiveAddress) === JSON.stringify(ctx.proposed),
        'The effective address is not the proposed address',
      );
      await ctx.page.goto(`${ctx.baseUrl}/clients/${ctx.clientId}`);
      const text = await ctx.page.getByTestId('effective-address').innerText();
      ctx.assert(text.includes(ctx.proposed.line1), 'The page does not show the proposed address');
    },
  },
  {
    patterns: [
      'the approval is refused with a message saying a different person must approve the change',
    ],
    run: async (ctx) => {
      ctx.assert(
        ctx.res.status >= 400 && ctx.res.status < 500,
        `Expected a refusal, got ${ctx.res.status}`,
      );
      const msg = ctx.res.body?.error?.message ?? '';
      ctx.assert(
        /different person/i.test(msg),
        `Message does not say a different person must approve: "${msg}"`,
      );
    },
  },
  {
    patterns: [
      "each approval is appended to the change history with the approver's name, role and time in the order given",
    ],
    run: async (ctx) => {
      const h = (await getChange(ctx)).history;
      const approvals = h.filter((e) => e.action === 'Approved');
      ctx.assert(
        approvals.length === 2,
        `Expected two approvals in history, found ${approvals.length}`,
      );
      const [a, b] = approvals;
      ctx.assert(
        a.role === 'SUPERVISING_PRINCIPAL' && a.actor === USERS.SUPERVISING_PRINCIPAL.name,
        'First approval is not by the Supervising Principal',
      );
      ctx.assert(
        b.role === 'TAX_OPERATIONS' && b.actor === USERS.TAX_OPERATIONS.name,
        'Second approval is not by Tax Operations',
      );
      ctx.assert(
        a.at && b.at && new Date(a.at) <= new Date(b.at),
        'Approvals are not in time order',
      );
      ctx.assert(
        h.indexOf(a) === ctx.baseline.length,
        'First approval was not appended after earlier entries',
      );
    },
  },
  {
    patterns: ['the address-effective entry is added only after Tax Operations approves'],
    run: async (ctx) => {
      const h = (await getChange(ctx)).history;
      const effective = h.findIndex((e) => e.action === 'Address effective');
      const tax = h.findIndex((e) => e.action === 'Approved' && e.role === 'TAX_OPERATIONS');
      ctx.assert(
        tax >= 0 && effective > tax,
        'The address-effective entry does not come after the Tax Operations approval',
      );
      ctx.assert(
        h.filter((e) => e.action === 'Address effective').length === 1,
        'Expected exactly one address-effective entry',
      );
    },
  },
  { patterns: ['earlier history entries are not changed'], run: expectEarlierUnchanged },
  {
    patterns: ['the server refuses the approval', 'the server refuses the refusal'],
    run: async (ctx) => {
      ctx.assert(ctx.res.status === 403, `Expected 403, got ${ctx.res.status}`);
    },
  },
  {
    patterns: ['the approve action is shown'],
    run: async (ctx) => {
      ctx.assert(
        await card(ctx).getByRole('button', { name: 'Approve address change' }).isVisible(),
        'No approve action is shown',
      );
    },
  },
  {
    patterns: ['no approve action is shown'],
    run: async (ctx) => {
      ctx.assert(
        (await ctx.page.getByRole('button', { name: 'Approve address change' }).count()) === 0,
        'An approve action is shown',
      );
    },
  },
  {
    patterns: ['a locked note names Tax Operations as the role that must approve'],
    run: async (ctx) => {
      const note = card(ctx).locator('.locked');
      ctx.assert((await note.count()) > 0, 'No locked note is shown');
      ctx.assert(
        /Tax Operations/.test(await note.first().innerText()),
        'The locked note does not name Tax Operations',
      );
    },
  },
  { patterns: ['the change is refused'], run: (ctx) => expectStatus(ctx, 'REFUSED') },
  {
    patterns: ['the refusal reason is recorded'],
    run: async (ctx) => {
      const h = (await getChange(ctx)).history;
      ctx.assert(
        h.some((e) => e.action === 'Refused' && e.detail === ctx.reason),
        'The refusal reason is not in the history',
      );
    },
  },
  {
    patterns: ['the refusal is not accepted'],
    run: async (ctx) => {
      const change = await getChange(ctx);
      ctx.assert(change.status !== 'REFUSED', 'The change was refused');
      ctx.assert(
        !change.history.some((e) => e.action === 'Refused'),
        'A refusal entry was recorded',
      );
    },
  },
  {
    patterns: ['a message is shown'],
    run: async (ctx) => {
      const box = card(ctx).getByLabel('Reason for refusal', { exact: true });
      const id = (await box.getAttribute('aria-describedby')) || '';
      const text = id ? (await ctx.page.locator(`[id="${id}"]`).innerText()).trim() : '';
      ctx.assert(text.length > 0, 'No message is shown');
    },
  },
  {
    patterns: ['the typed reason stays in the box'],
    run: async (ctx) => {
      const v = await card(ctx).getByLabel('Reason for refusal').inputValue();
      ctx.assert(v === ctx.reason, 'The typed reason is not in the box');
    },
  },
  {
    patterns: ['the new address never takes effect'],
    run: async (ctx) => {
      const change = await getChange(ctx);
      ctx.assert(change.status !== 'EFFECTIVE', 'The change became effective');
      ctx.assert(
        !change.history.some((e) => e.action === 'Address effective'),
        'An address-effective entry exists',
      );
    },
  },
  {
    patterns: [
      "the refusal is appended to the change history with the refuser's name, role, time and reason",
    ],
    run: async (ctx) => {
      const h = (await getChange(ctx)).history;
      const last = h[h.length - 1];
      ctx.assert(h.length === ctx.baseline.length + 1, 'Exactly one entry should be appended');
      ctx.assert(
        last.actor === USERS.TAX_OPERATIONS.name && last.role === 'TAX_OPERATIONS',
        'The refusal entry has the wrong name or role',
      );
      ctx.assert(last.at && !isNaN(new Date(last.at)), 'The refusal entry has no time');
      ctx.assert(
        String(last.detail).includes(ctx.reason),
        'The refusal entry does not have the reason',
      );
    },
  },
  {
    patterns: ['the server answers with a conflict'],
    run: async (ctx) => {
      ctx.assert(ctx.res.status === 409, `Expected 409, got ${ctx.res.status}`);
    },
  },
  {
    patterns: [
      'the server answers with the same conflict as a change that is not waiting for approval',
    ],
    run: async (ctx) => {
      ctx.assert(ctx.res.status === 409, `Expected 409, got ${ctx.res.status}`);
      ctx.assert(ctx.res.body?.error?.code === 'CONFLICT', 'Expected a CONFLICT error');
      ctx.assert(
        /not waiting for approval/i.test(ctx.res.body?.error?.message ?? ''),
        'Message does not say the change is not waiting for approval',
      );
    },
  },
  {
    patterns: ['the fresh address change is accepted'],
    run: async (ctx) => {
      ctx.assert(
        ctx.res.status === 201,
        `Expected 201, got ${ctx.res.status}: ${JSON.stringify(ctx.res.body)}`,
      );
    },
  },
  {
    patterns: ["the refused change stays in the client's list of address changes"],
    run: async (ctx) => {
      const change = await getChange(ctx);
      ctx.assert(change.status === 'REFUSED', 'The refused change is not refused any more');
    },
  },
  {
    patterns: ['the client has no open change'],
    run: async (ctx) => {
      const r = row(ctx, await clientName(ctx));
      ctx.assert(
        /None open/i.test(await r.innerText()),
        'The client row does not say there is no open change',
      );
    },
  },
  {
    patterns: ['the client is not marked as waiting'],
    run: async (ctx) => {
      const r = row(ctx, await clientName(ctx));
      ctx.assert(
        !/waiting|approval/i.test(await r.innerText()),
        'The client row is marked as waiting',
      );
      ctx.assert(
        (await r.locator('.needs-person, .dot').count()) === 0 &&
          !(await r.getAttribute('class')).includes('needs-person'),
        'The client row is highlighted as waiting',
      );
    },
  },
  {
    patterns: ['the client is not counted as waiting in the summary counts'],
    run: async (ctx) => {
      const s = stat(ctx, 'Address changes to approve');
      ctx.assert(
        (await s.locator('.figure').innerText()).trim() === '0',
        'The to-approve count is not 0',
      );
      ctx.assert(
        (await ctx.page
          .getByRole('button', { name: /^To approve/ })
          .locator('.segment-count')
          .count()) === 0,
        'The To approve filter shows a count',
      );
    },
  },
  {
    patterns: ['the refused client is not shown'],
    run: async (ctx) => {
      const name = ctx.name || (await clientName(ctx));
      const dialog = ctx.page.getByRole('dialog', { name: 'Search' });
      const scope = (await dialog.count()) ? dialog.getByRole('option') : ctx.page.getByRole('row');
      ctx.assert(
        (await scope.filter({ hasText: name }).count()) === 0,
        'The refused client is shown',
      );
    },
  },
  {
    patterns: ['no waiting note is shown on the mailing address card'],
    run: async (ctx) => {
      const c = ctx.page.getByRole('region', { name: 'Mailing address', exact: true });
      ctx.assert(/mailing address/i.test(await c.innerText()), 'Mailing address card not found');
      ctx.assert(!/waiting/i.test(await c.innerText()), 'A waiting note is shown');
      ctx.assert((await c.locator('.pending-note').count()) === 0, 'A waiting note is shown');
    },
  },
  {
    patterns: ['the client result is not marked as waiting'],
    run: async (ctx) => {
      const o = ctx.page.getByRole('option').filter({ hasText: ctx.name });
      ctx.assert((await o.count()) > 0, 'The client result is not listed');
      ctx.assert(
        (await o.first().locator('.dot').count()) === 0,
        'The client result is marked as waiting',
      );
    },
  },
  {
    patterns: ["the summary approval note reads 'Waiting for you'"],
    run: async (ctx) => {
      const note = (
        await stat(ctx, 'Address changes to approve').locator('.stat-note').innerText()
      ).trim();
      ctx.assert(note === 'Waiting for you', `The note reads "${note}"`);
    },
  },
  {
    patterns: ['the summary approval note names Tax Operations as the role that must approve'],
    run: async (ctx) => {
      const note = await stat(ctx, 'Address changes to approve').locator('.stat-note').innerText();
      ctx.assert(/Tax Operations/.test(note), `The note reads "${note}"`);
    },
  },
  {
    patterns: [
      'the change card shows the steps Requested, Supervising Principal approval, Tax Operations approval and In effect',
    ],
    run: async (ctx) => {
      const labels = (await card(ctx).locator('.step-label').allInnerTexts()).map((s) => s.trim());
      const want = [
        'Requested',
        'Supervising Principal approval',
        'Tax Operations approval',
        'In effect',
      ];
      ctx.assert(
        JSON.stringify(labels) === JSON.stringify(want),
        `Steps are: ${labels.join(', ')}`,
      );
    },
  },
  {
    patterns: ['each approval step names its approver'],
    run: async (ctx) => {
      const steps = card(ctx).locator('.step');
      const sp = await steps.filter({ hasText: 'Supervising Principal approval' }).innerText();
      const tax = await steps.filter({ hasText: 'Tax Operations approval' }).innerText();
      ctx.assert(
        sp.includes(USERS.SUPERVISING_PRINCIPAL.name),
        'The Supervising Principal step does not name its approver',
      );
      ctx.assert(
        tax.includes(USERS.TAX_OPERATIONS.name),
        'The Tax Operations step does not name its approver',
      );
    },
  },
  {
    patterns: ['the change card shows the refusal reason'],
    run: async (ctx) => {
      ctx.assert(
        (await card(ctx).innerText()).includes(ctx.reason),
        'The refusal reason is not on the card',
      );
    },
  },
  {
    patterns: ['the change card shows who refused it and when'],
    run: async (ctx) => {
      const text = await card(ctx).innerText();
      const h = (await getChange(ctx)).history;
      const when = new Date(h[h.length - 1].at).toLocaleString('en-US', {
        dateStyle: 'medium',
        timeStyle: 'short',
      });
      ctx.assert(text.includes(USERS.TAX_OPERATIONS.name), 'Who refused it is not shown');
      ctx.assert(text.includes(when), `The refusal time (${when}) is not shown`);
    },
  },
  {
    patterns: ['the refusal reason is also shown in the change history'],
    run: async (ctx) => {
      const hist = card(ctx).getByRole('region', { name: 'History' });
      ctx.assert(
        (await hist.innerText()).includes(ctx.reason),
        'The reason is not in the change history',
      );
    },
  },
  {
    patterns: [
      'the advisor sees that a move to another state needs two approvals, a Supervising Principal and then Tax Operations',
    ],
    run: async (ctx) => {
      const hint = await ctx.page.locator('.route-hint').innerText();
      ctx.assert(
        /two approvals/i.test(hint) &&
          /Supervising Principal/.test(hint) &&
          /Tax Operations/.test(hint),
        `Hint: "${hint}"`,
      );
    },
  },
  {
    patterns: ['the notice says a Supervising Principal and then Tax Operations must approve it'],
    run: async (ctx) => {
      const t = await ctx.page.locator('.notice').first().innerText();
      const sp = t.indexOf('Supervising Principal');
      ctx.assert(
        sp >= 0 && t.indexOf('Tax Operations') > sp && /approve/i.test(t),
        `Notice: "${t}"`,
      );
    },
  },
  {
    patterns: ['the notice says the current address stays effective until then'],
    run: async (ctx) => {
      const t = await ctx.page.locator('.notice').first().innerText();
      ctx.assert(/current address stays (in effect|effective)/i.test(t), `Notice: "${t}"`);
    },
  },
  {
    patterns: ['the confirmation says the change still waits for Tax Operations'],
    run: async (ctx) => {
      ctx.assert(
        /Tax Operations/.test(ctx.notice) && /wait/i.test(ctx.notice),
        `Confirmation: "${ctx.notice}"`,
      );
    },
  },
  {
    patterns: ['the confirmation does not say the new address is effective'],
    run: async (ctx) => {
      ctx.assert(
        !/address is effective|takes effect|is in effect/i.test(ctx.notice),
        `Confirmation: "${ctx.notice}"`,
      );
    },
  },
  {
    patterns: ['the change takes effect at once'],
    run: async (ctx) => {
      const view = await getView(ctx);
      const change = view.addressChanges[0];
      ctx.changeId = change.id;
      ctx.assert(change.status === 'EFFECTIVE', `Status is ${change.status}`);
      ctx.assert(
        view.client.effectiveAddress.line1 === SAME_STATE.line1,
        'The effective address was not updated',
      );
      const t = await ctx.page.getByTestId('effective-address').innerText();
      ctx.assert(t.includes(SAME_STATE.line1), 'The page does not show the new address');
    },
  },
  {
    patterns: ['there is no approval step'],
    run: async (ctx) => {
      const labels = (await card(ctx).locator('.step-label').allInnerTexts()).join('|');
      ctx.assert(!/approval/i.test(labels), `Steps: ${labels}`);
    },
  },
  {
    patterns: ['there are no flagged documents'],
    run: async (ctx) => {
      const change = await getChange(ctx);
      ctx.assert(change.flaggedDocuments.length === 0, 'Documents are flagged');
      ctx.assert(
        (await card(ctx).locator('.doc-list li').count()) === 0,
        'Documents are listed on the card',
      );
    },
  },
  {
    patterns: [
      'the picker offers Tax Operations alongside Advisor, Supervising Principal and Operations',
    ],
    run: async (ctx) => {
      const opts = (await ctx.page.getByLabel('Acting as').locator('option').allInnerTexts()).map(
        (s) => s.trim(),
      );
      for (const n of ['Advisor', 'Supervising Principal', 'Operations', 'Tax Operations']) {
        ctx.assert(opts.includes(n), `The picker does not offer ${n}: ${opts.join(', ')}`);
      }
    },
  },
  {
    patterns: ["the top bar shows the Tax Operations demo user's name and initials"],
    run: async (ctx) => {
      const t = await ctx.page.locator('.topbar').innerText();
      ctx.assert(t.includes('Taylor Brooks'), 'The name is not shown');
      ctx.assert(
        /\bTB\b/.test(await ctx.page.locator('.topbar .avatar').innerText()),
        'The initials TB are not shown',
      );
    },
  },
];

async function fillForm(ctx, a) {
  await ctx.page.getByLabel('Street address').fill(a.line1);
  await ctx.page.getByLabel('City').fill(a.city);
  await ctx.page.getByLabel('State').selectOption(a.state);
  await ctx.page.getByLabel('ZIP code').fill(a.postalCode);
}
