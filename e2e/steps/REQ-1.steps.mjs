/* eslint-disable -- generated code */
const ADVISOR = { name: 'Alex Morgan', role: 'ADVISOR' };
const PRINCIPAL = { name: 'Priya Shah', role: 'SUPERVISING_PRINCIPAL' };
const TAX = { name: 'Taylor Brooks', role: 'TAX_OPERATIONS' };
const CLIENT_ID = 'C-1001';
const NEW_ADDRESS = { line1: '10 Broadway', city: 'New York', state: 'NY', postalCode: '10004' };

let current = {};

async function api(ctx, method, path, data) {
  const res = await ctx.page.request.fetch(ctx.baseUrl + path, { method, data });
  let body = null;
  try {
    body = await res.json();
  } catch {}
  return { status: res.status(), body };
}
async function getView(ctx) {
  const r = await api(ctx, 'GET', `/api/clients/${CLIENT_ID}`);
  return r.body;
}
async function latestChange(ctx) {
  return (await getView(ctx)).addressChanges[0];
}
async function propose(ctx) {
  const r = await api(ctx, 'POST', `/api/clients/${CLIENT_ID}/address-changes`, {
    actor: ADVISOR,
    proposedAddress: NEW_ADDRESS,
  });
  ctx.assert(r.status === 201, 'Could not create the address change: ' + JSON.stringify(r.body));
  current = { changeId: r.body.addressChanges[0].id, previous: r.body.client.effectiveAddress };
}
async function approveApi(ctx, actor) {
  return api(ctx, 'POST', `/api/address-changes/${current.changeId}/approve`, { actor });
}
async function openClient(ctx) {
  await ctx.page.goto(`${ctx.baseUrl}/clients/${CLIENT_ID}`);
  await ctx.page.getByRole('heading', { level: 1 }).waitFor();
}
async function setRole(ctx, label) {
  await ctx.page.getByLabel('Acting as').selectOption({ label });
}
async function approveInUi(ctx, label) {
  await openClient(ctx);
  await setRole(ctx, label);
  await ctx.page.getByRole('button', { name: 'Approve address change' }).click();
  await ctx.page
    .getByText(/^Approved\./)
    .first()
    .waitFor();
}
const card = (ctx) => ctx.page.getByRole('article', { name: `Address change ${current.changeId}` });
const fmt = (a) => `${a.line1}, ${a.city}, ${a.state} ${a.postalCode}`;

const waitingPrincipal = async (ctx) => propose(ctx);
const waitingTax = async (ctx) => {
  await propose(ctx);
  const r = await approveApi(ctx, PRINCIPAL);
  ctx.assert(r.status === 200, 'Principal approval failed: ' + JSON.stringify(r.body));
};

export default [
  {
    patterns: ['The application is open'],
    run: async (ctx) => {
      await ctx.page.goto(ctx.baseUrl + '/clients');
      await ctx.page.getByLabel('Acting as').waitFor();
    },
  },
  {
    patterns: ['The user opens the acting role picker'],
    run: async (ctx) => {
      await ctx.page.getByLabel('Acting as').focus();
    },
  },
  {
    patterns: ['Tax Operations is available as an acting role'],
    run: async (ctx) => {
      const n = await ctx.page
        .getByLabel('Acting as')
        .locator('option', { hasText: 'Tax Operations' })
        .count();
      ctx.assert(n > 0, 'Tax Operations is not an option in the acting role picker');
    },
  },
  {
    patterns: ['The user selects Tax Operations'],
    run: async (ctx) => setRole(ctx, 'Tax Operations'),
  },
  {
    patterns: ['The acting role is Tax Operations'],
    run: async (ctx) => {
      const sel = ctx.page.getByLabel('Acting as');
      const text = await sel.locator('option:checked').innerText();
      ctx.assert(text.trim() === 'Tax Operations', `Acting role is "${text}"`);
    },
  },
  {
    patterns: [
      'A client has an out-of-state address change waiting for Supervising Principal approval',
    ],
    run: waitingPrincipal,
  },
  {
    patterns: [
      'An out-of-state address change is waiting for Tax Operations approval after Supervising Principal approval',
    ],
    run: waitingTax,
  },
  {
    patterns: ['A Supervising Principal approves the change'],
    run: async (ctx) => {
      const r = await approveApi(ctx, PRINCIPAL);
      ctx.assert(r.status === 200, 'Principal approval failed: ' + JSON.stringify(r.body));
    },
  },
  {
    patterns: ['A Supervising Principal approves the change on the client page'],
    run: async (ctx) => approveInUi(ctx, 'Supervising Principal'),
  },
  {
    patterns: [
      'The change waits for Tax Operations approval',
      'The change still waits for Tax Operations approval',
    ],
    run: async (ctx) => {
      const c = await latestChange(ctx);
      ctx.assert(c.status === 'PENDING_TAX_OPERATIONS_APPROVAL', `Change status is ${c.status}`);
    },
  },
  {
    patterns: ['The change still waits for Supervising Principal approval'],
    run: async (ctx) => {
      const c = await latestChange(ctx);
      ctx.assert(c.status === 'PENDING_PRINCIPAL_APPROVAL', `Change status is ${c.status}`);
    },
  },
  {
    patterns: ['A different person acting as Tax Operations approves the change through the API'],
    run: async (ctx) => {
      current.result = await approveApi(ctx, TAX);
    },
  },
  {
    patterns: ['A different person acting as Tax Operations approves the change'],
    run: async (ctx) => approveInUi(ctx, 'Tax Operations'),
  },
  {
    patterns: ['A person acting as Tax Operations attempts to approve the change through the API'],
    run: async (ctx) => {
      current.result = await approveApi(ctx, TAX);
    },
  },
  {
    patterns: [
      'The person who gave the Supervising Principal approval attempts to approve the change as Tax Operations through the API',
    ],
    run: async (ctx) => {
      current.result = await approveApi(ctx, { name: PRINCIPAL.name, role: 'TAX_OPERATIONS' });
    },
  },
  {
    patterns: ['The approval is accepted'],
    run: async (ctx) => {
      const s = current.result && current.result.status;
      ctx.assert(s >= 200 && s < 300, `Approval was not accepted (status ${s})`);
    },
  },
  {
    patterns: ['The approval is rejected'],
    run: async (ctx) => {
      const s = current.result && current.result.status;
      ctx.assert(s >= 400 && s < 500, `Approval was not rejected (status ${s})`);
    },
  },
  {
    patterns: ["The proposed address becomes the client's effective mailing address"],
    run: async (ctx) => {
      const v = await getView(ctx);
      ctx.assert(
        fmt(v.client.effectiveAddress) === fmt(NEW_ADDRESS),
        `Effective address is ${fmt(v.client.effectiveAddress)}`,
      );
    },
  },
  {
    patterns: ["The client's current mailing address remains effective"],
    run: async (ctx) => {
      const v = await getView(ctx);
      ctx.assert(
        fmt(v.client.effectiveAddress) === fmt(current.previous),
        `Effective address is ${fmt(v.client.effectiveAddress)}`,
      );
    },
  },
  {
    patterns: ['The address change history shows both approvals'],
    run: async (ctx) => {
      await openClient(ctx);
      const items = card(ctx).locator('.timeline li').filter({ hasText: 'Approved' });
      const n = await items.count();
      ctx.assert(n === 2, `Expected 2 approvals in history, found ${n}`);
    },
  },
  {
    patterns: ["Each approval shows the approver's name, role and time"],
    run: async (ctx) => {
      const items = card(ctx)
        .locator('.timeline li')
        .filter({ has: ctx.page.locator('b', { hasText: 'Approved' }) });
      const n = await items.count();
      ctx.assert(n === 2, `Expected 2 approvals, found ${n}`);
      const expect = [/Priya Shah · Supervising Principal/, /Taylor Brooks · Tax Operations/];
      for (let i = 0; i < n; i++) {
        const li = items.nth(i);
        const text = await li.innerText();
        ctx.assert(expect[i].test(text), `Approval ${i + 1} lacks name and role: ${text}`);
        ctx.assert((await li.locator('time').count()) > 0, `Approval ${i + 1} shows no time`);
        const t = (await li.locator('time').first().innerText()).trim();
        ctx.assert(t.length > 0, `Approval ${i + 1} time is empty`);
      }
    },
  },
  {
    patterns: ['An Advisor is entering an address change for a client'],
    run: async (ctx) => {
      await openClient(ctx);
      await setRole(ctx, 'Advisor');
      await ctx.page.getByRole('region', { name: 'Change mailing address' }).waitFor();
    },
  },
  {
    patterns: ["The Advisor selects a state different from the client's current state"],
    run: async (ctx) => {
      await ctx.page
        .getByRole('region', { name: 'Change mailing address' })
        .getByLabel('State')
        .selectOption('NY');
    },
  },
  {
    patterns: [
      'The form indicates that both Supervising Principal and Tax Operations approval are required',
    ],
    run: async (ctx) => {
      const hint = ctx.page.locator('.route-hint');
      const text = await hint.innerText();
      ctx.assert(
        /Supervising Principal/.test(text) && /Tax Operations/.test(text) && /required/i.test(text),
        `Form hint is: ${text}`,
      );
    },
  },
  {
    patterns: ['The user views the address change'],
    run: async (ctx) => {
      await openClient(ctx);
      await card(ctx).waitFor();
    },
  },
  {
    patterns: ['Both Supervising Principal and Tax Operations approval stages are shown'],
    run: async (ctx) => {
      const steps = card(ctx).getByRole('list', { name: 'Progress' });
      const text = await steps.innerText();
      ctx.assert(/Principal approval/.test(text), `Principal stage missing: ${text}`);
      ctx.assert(/Tax Operations approval/.test(text), `Tax Operations stage missing: ${text}`);
    },
  },
  {
    patterns: ['Supervising Principal approval is shown as the current stage'],
    run: async (ctx) => {
      const cur = card(ctx)
        .getByRole('list', { name: 'Progress' })
        .locator('li[aria-current="step"]');
      ctx.assert((await cur.count()) === 1, 'No single current stage');
      const t = await cur.innerText();
      ctx.assert(/Principal approval/.test(t), `Current stage is: ${t}`);
    },
  },
  {
    patterns: ['Tax Operations approval is shown as the current stage'],
    run: async (ctx) => {
      const cur = card(ctx)
        .getByRole('list', { name: 'Progress' })
        .locator('li[aria-current="step"]');
      ctx.assert((await cur.count()) === 1, 'No single current stage');
      const t = await cur.innerText();
      ctx.assert(/Tax Operations approval/.test(t), `Current stage is: ${t}`);
    },
  },
  {
    patterns: ['The page indicates that the change is waiting for Tax Operations'],
    run: async (ctx) => {
      const t = await ctx.page.locator('main').innerText();
      ctx.assert(
        /waits? for Tax Operations|waiting for Tax Operations/i.test(t),
        'Page does not say the change is waiting for Tax Operations',
      );
    },
  },
  {
    patterns: ['The page indicates that the current mailing address remains effective'],
    run: async (ctx) => {
      const t = await ctx.page.locator('main').innerText();
      ctx.assert(
        /current (mailing )?address (remains|stays) (effective|in effect)/i.test(t),
        'Page does not say the current address remains effective',
      );
    },
  },
  {
    patterns: [
      'A caller requests the client list through the API',
      'The caller requests the client list through the API',
    ],
    run: async (ctx) => {
      current.list = await api(ctx, 'GET', '/api/clients');
    },
  },
  {
    patterns: ["The client's address change is reported as pending"],
    run: async (ctx) => {
      const c = current.list.body.clients.find((x) => x.id === CLIENT_ID);
      ctx.assert(c && c.pendingChangeStatus, 'Client address change is not reported as pending');
    },
  },
  {
    patterns: ["The client's address change is no longer reported as pending"],
    run: async (ctx) => {
      const c = current.list.body.clients.find((x) => x.id === CLIENT_ID);
      ctx.assert(c && !c.pendingChangeStatus, `Still pending: ${c && c.pendingChangeStatus}`);
    },
  },
  {
    patterns: ['The user opens the client list'],
    run: async (ctx) => {
      await ctx.page.goto(ctx.baseUrl + '/clients');
      await ctx.page.locator('.summary').waitFor();
    },
  },
  {
    patterns: [
      'The approval summary reflects that the change is waiting for Tax Operations approval',
    ],
    run: async (ctx) => {
      const stat = ctx.page
        .locator('.summary .stat')
        .filter({ hasText: 'Address changes to approve' });
      const t = await stat.innerText();
      ctx.assert(/waiting for Tax Operations approval/i.test(t), `Approval summary says: ${t}`);
    },
  },
];
