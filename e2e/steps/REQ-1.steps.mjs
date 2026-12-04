/* eslint-disable -- generated code */
const USERS = {
  ADVISOR: { name: 'Alex Morgan', role: 'ADVISOR' },
  SUPERVISING_PRINCIPAL: { name: 'Priya Shah', role: 'SUPERVISING_PRINCIPAL' },
  OPERATIONS: { name: 'Sam Rivera', role: 'OPERATIONS' },
  TAX_OPERATIONS: { name: 'Taylor Brooks', role: 'TAX_OPERATIONS' },
};
const OTHER_TAX = { name: 'Morgan Ellis', role: 'TAX_OPERATIONS' };
const CLIENT_ID = 'C-1001';
const OUT_OF_STATE = { line1: '10 Broadway', city: 'New York', state: 'NY', postalCode: '10004' };
const SAME_STATE = {
  line1: '5 Witherspoon Street',
  city: 'Princeton',
  state: 'NJ',
  postalCode: '08542',
};

let S = {};
const st = (ctx) => (ctx.__req1 ??= S);

async function call(ctx, method, path, body) {
  const res = await ctx.page.request.fetch(ctx.baseUrl + path, {
    method,
    headers: { 'content-type': 'application/json' },
    ...(body !== undefined && { data: body }),
  });
  let json = null;
  try {
    json = await res.json();
  } catch {}
  return { status: res.status(), json };
}
const getView = async (ctx) => (await call(ctx, 'GET', `/api/clients/${st(ctx).clientId}`)).json;
const latest = async (ctx) => (await getView(ctx)).addressChanges[0];

async function setRoleUi(ctx, label) {
  await ctx.page.goto(ctx.baseUrl + '/clients');
  await ctx.page.getByLabel('Acting as').selectOption({ label });
}

async function propose(ctx, address) {
  const s = st(ctx);
  s.clientId = CLIENT_ID;
  const before = await getView(ctx);
  s.previousAddress = before.client.effectiveAddress;
  s.proposed = address;
  const r = await call(ctx, 'POST', `/api/clients/${CLIENT_ID}/address-changes`, {
    actor: USERS.ADVISOR,
    proposedAddress: address,
  });
  ctx.assert(r.status === 201, `could not propose address change: ${r.status}`);
  s.changeId = r.json.addressChanges[0].id;
}
async function approve(ctx, actor) {
  const r = await call(ctx, 'POST', `/api/address-changes/${st(ctx).changeId}/approve`, { actor });
  st(ctx).lastApproval = r;
  return r;
}
const principalPending = async (ctx) => {
  S = {};
  ctx.__req1 = S;
  await propose(ctx, OUT_OF_STATE);
};
const taxPending = async (ctx) => {
  await principalPending(ctx);
  const r = await approve(ctx, USERS.SUPERVISING_PRINCIPAL);
  ctx.assert(r.status === 200, `principal approval failed: ${r.status}`);
  st(ctx).principal = USERS.SUPERVISING_PRINCIPAL;
};

const attempt = (actor) => async (ctx) => {
  await approve(ctx, actor);
};

const stillAwaits = (status, label) => async (ctx) => {
  const c = await latest(ctx);
  ctx.assert(c.status === status, `expected change to await ${label}, status is ${c.status}`);
};
const sameAddr = (a, b) => ['line1', 'city', 'state', 'postalCode'].every((k) => a[k] === b[k]);

export default [
  {
    patterns: ['a user opens the acting-role picker'],
    run: async (ctx) => {
      await ctx.page.goto(ctx.baseUrl + '/clients');
      await ctx.page.getByLabel('Acting as').waitFor();
    },
  },
  {
    patterns: ['Tax Operations is available as a role'],
    run: async (ctx) => {
      const opts = await ctx.page.getByLabel('Acting as').locator('option').allTextContents();
      ctx.assert(
        opts.some((o) => o.trim() === 'Tax Operations'),
        `roles: ${opts.join(', ')}`,
      );
    },
  },
  {
    patterns: [
      'a client has an out-of-state address change awaiting Supervising Principal approval',
    ],
    run: principalPending,
  },
  {
    patterns: ['a Supervising Principal approves the address change'],
    run: async (ctx) => {
      await setRoleUi(ctx, 'Supervising Principal');
      await ctx.page.goto(ctx.baseUrl + `/clients/${st(ctx).clientId}`);
      await ctx.page.getByRole('button', { name: 'Approve address change' }).click();
      await ctx.page.getByText(/Approved\./).waitFor();
    },
  },
  {
    patterns: ['the change awaits Tax Operations approval'],
    run: stillAwaits('PENDING_TAX_OPERATIONS_APPROVAL', 'Tax Operations approval'),
  },
  {
    patterns: ["the client's current address remains effective"],
    run: async (ctx) => {
      const v = await getView(ctx);
      ctx.assert(
        sameAddr(v.client.effectiveAddress, st(ctx).previousAddress),
        `effective address changed to ${JSON.stringify(v.client.effectiveAddress)}`,
      );
    },
  },
  {
    patterns: [
      'a client has an out-of-state address change awaiting Tax Operations approval after Supervising Principal approval',
    ],
    run: taxPending,
  },
  {
    patterns: [
      'a different person acting as Tax Operations approves the address change through the API',
    ],
    run: async (ctx) => {
      await approve(ctx, OTHER_TAX);
    },
  },
  {
    patterns: ['the approval is accepted'],
    run: async (ctx) => {
      const r = st(ctx).lastApproval;
      ctx.assert(r && r.status >= 200 && r.status < 300, `approval status ${r && r.status}`);
    },
  },
  {
    patterns: ["the proposed address becomes the client's effective address"],
    run: async (ctx) => {
      const v = await getView(ctx);
      ctx.assert(
        sameAddr(v.client.effectiveAddress, st(ctx).proposed),
        `effective is ${JSON.stringify(v.client.effectiveAddress)}`,
      );
    },
  },
  {
    patterns: ['the address change is effective'],
    run: async (ctx) => {
      const c = await latest(ctx);
      ctx.assert(c.status === 'EFFECTIVE', `status is ${c.status}`);
    },
  },
  {
    patterns: ['a client has a saved address'],
    run: async (ctx) => {
      S = {};
      ctx.__req1 = S;
      S.clientId = CLIENT_ID;
      const v = await getView(ctx);
      ctx.assert(v.client.effectiveAddress.line1, 'client has no saved address');
      S.previousAddress = v.client.effectiveAddress;
    },
  },
  {
    patterns: ['an Advisor submits a valid different address in the same state'],
    run: async (ctx) => {
      const s = st(ctx);
      s.proposed = SAME_STATE;
      await setRoleUi(ctx, 'Advisor');
      await ctx.page.goto(ctx.baseUrl + `/clients/${s.clientId}`);
      await ctx.page.getByLabel('Street address').fill(SAME_STATE.line1);
      await ctx.page.getByLabel('City').fill(SAME_STATE.city);
      await ctx.page.getByLabel('State').selectOption(SAME_STATE.state);
      await ctx.page.getByLabel('ZIP', { exact: false }).fill(SAME_STATE.postalCode);
      await ctx.page.getByRole('button', { name: 'Submit address change' }).click();
      await ctx.page.getByText('The new address is effective.').waitFor();
    },
  },
  {
    patterns: ["the proposed address becomes the client's effective address immediately"],
    run: async (ctx) => {
      const v = await getView(ctx);
      ctx.assert(
        sameAddr(v.client.effectiveAddress, st(ctx).proposed),
        `effective is ${JSON.stringify(v.client.effectiveAddress)}`,
      );
      const shown = await ctx.page.getByTestId('effective-address').textContent();
      ctx.assert(shown.includes(st(ctx).proposed.line1), `page shows ${shown}`);
    },
  },
  {
    patterns: ['the address change does not require approval'],
    run: async (ctx) => {
      const c = await latest(ctx);
      ctx.assert(
        c.status === 'EFFECTIVE' && c.changesState === false,
        `status ${c.status}, changesState ${c.changesState}`,
      );
    },
  },
  {
    patterns: ['a Tax Operations user attempts to approve the address change through the API'],
    run: attempt(USERS.TAX_OPERATIONS),
  },
  {
    patterns: ['the approval is rejected'],
    run: async (ctx) => {
      const r = st(ctx).lastApproval;
      ctx.assert(r && r.status >= 400 && r.status < 500, `approval status ${r && r.status}`);
    },
  },
  {
    patterns: ['the change still awaits Supervising Principal approval'],
    run: stillAwaits('PENDING_PRINCIPAL_APPROVAL', 'Supervising Principal approval'),
  },
  {
    patterns: ['an Advisor attempts to approve the address change through the API'],
    run: attempt(USERS.ADVISOR),
  },
  {
    patterns: ['an Operations user attempts to approve the address change through the API'],
    run: attempt(USERS.OPERATIONS),
  },
  {
    patterns: ['a Supervising Principal attempts to approve the address change through the API'],
    run: attempt(USERS.SUPERVISING_PRINCIPAL),
  },
  {
    patterns: ['the change still awaits Tax Operations approval'],
    run: stillAwaits('PENDING_TAX_OPERATIONS_APPROVAL', 'Tax Operations approval'),
  },
  {
    patterns: [
      'the person who gave the Supervising Principal approval attempts to approve the change as Tax Operations through the API',
    ],
    run: async (ctx) => {
      await approve(ctx, { name: USERS.SUPERVISING_PRINCIPAL.name, role: 'TAX_OPERATIONS' });
    },
  },
  {
    patterns: [
      'an out-of-state address change has been approved by a Supervising Principal and a different Tax Operations person',
    ],
    run: async (ctx) => {
      await taxPending(ctx);
      const r = await approve(ctx, OTHER_TAX);
      ctx.assert(r.status === 200, `tax approval failed: ${r.status}`);
    },
  },
  {
    patterns: ["a user opens the client's address change history"],
    run: async (ctx) => {
      await ctx.page.goto(ctx.baseUrl + `/clients/${st(ctx).clientId}`);
      await ctx.page.getByRole('region', { name: 'History' }).first().waitFor();
    },
  },
  {
    patterns: [
      "the history shows the Supervising Principal approval with the approver's name, role and approval time",
    ],
    run: async (ctx) => {
      const text = await historyEntry(
        ctx,
        USERS.SUPERVISING_PRINCIPAL.name,
        'Supervising Principal',
      );
      ctx.assert(text, 'no Supervising Principal approval entry with name, role and time');
    },
  },
  {
    patterns: [
      "the history shows the Tax Operations approval with the approver's name, role and approval time",
    ],
    run: async (ctx) => {
      const text = await historyEntry(ctx, OTHER_TAX.name, 'Tax Operations');
      ctx.assert(text, 'no Tax Operations approval entry with name, role and time');
    },
  },
  {
    patterns: ['an Advisor enters an address in a different state'],
    run: async (ctx) => {
      S = {};
      ctx.__req1 = S;
      await setRoleUi(ctx, 'Advisor');
      await ctx.page.goto(ctx.baseUrl + `/clients/${CLIENT_ID}`);
      await ctx.page.getByLabel('Street address').fill(OUT_OF_STATE.line1);
      await ctx.page.getByLabel('City').fill(OUT_OF_STATE.city);
      await ctx.page.getByLabel('State').selectOption(OUT_OF_STATE.state);
    },
  },
  {
    patterns: [
      'the Advisor sees before submission that Supervising Principal approval is required first, followed by Tax Operations approval',
    ],
    run: async (ctx) => {
      const form = ctx.page.getByRole('region', { name: 'Change mailing address' });
      const text = (await form.textContent()) || '';
      const sp = text.indexOf('Supervising Principal');
      const tax = text.indexOf('Tax Operations');
      ctx.assert(sp >= 0 && tax > sp, `form text does not state the approval order: ${text}`);
      ctx.assert(
        await form.getByRole('button', { name: 'Submit address change' }).isVisible(),
        'form already submitted',
      );
    },
  },
  {
    patterns: ["a user opens the client's address change"],
    run: async (ctx) => {
      await ctx.page.goto(ctx.baseUrl + `/clients/${st(ctx).clientId}`);
      await ctx.page.getByRole('article', { name: new RegExp(st(ctx).changeId) }).waitFor();
    },
  },
  {
    patterns: ['both the Supervising Principal and Tax Operations approval stages are shown'],
    run: async (ctx) => {
      const steps = changeSteps(ctx);
      for (const name of ['Supervising Principal', 'Tax Operations']) {
        ctx.assert(await steps.getByText(name).first().isVisible(), `${name} stage not shown`);
      }
    },
  },
  {
    patterns: ['the Supervising Principal stage is shown as current'],
    run: async (ctx) => currentStage(ctx, 'Supervising Principal'),
  },
  {
    patterns: ['the Tax Operations stage is shown as current'],
    run: async (ctx) => currentStage(ctx, 'Tax Operations'),
  },
  {
    patterns: ['a Tax Operations user opens the client list'],
    run: async (ctx) => {
      await setRoleUi(ctx, 'Tax Operations');
      await ctx.page.getByRole('table').waitFor();
    },
  },
  {
    patterns: ['the client is identified as having a pending address change'],
    run: async (ctx) => {
      const s = st(ctx);
      if (s.listResponse) {
        const c = s.listResponse.clients.find((x) => x.id === s.clientId);
        ctx.assert(
          c && c.pendingChangeStatus,
          `client has no pending change flag: ${JSON.stringify(c)}`,
        );
        return;
      }
      const row = ctx.page.getByRole('row').filter({ hasText: s.clientId });
      const text = (await row.textContent()) || '';
      ctx.assert(
        /awaiting approval|pending/i.test(text),
        `row does not show pending change: ${text}`,
      );
    },
  },
  {
    patterns: ['the pending change is included in the approval summary'],
    run: async (ctx) => {
      const stat = ctx.page.locator('.stat').filter({ hasText: 'Address changes to approve' });
      const value = ((await stat.locator('.figure').textContent()) || '').trim();
      ctx.assert(Number(value) >= 1, `approval summary count is "${value}"`);
    },
  },
  {
    patterns: ['a caller requests the client list through the API'],
    run: async (ctx) => {
      const r = await call(ctx, 'GET', '/api/clients');
      ctx.assert(r.status === 200, `status ${r.status}`);
      st(ctx).listResponse = r.json;
    },
  },
  ...[
    ['Supervising Principal', 'Supervising Principal'],
    ['Tax Operations', 'Tax Operations'],
    ['Advisor', 'Advisor'],
    ['Operations', 'Operations'],
  ].flatMap(([word, label]) => [
    {
      patterns: [
        `a ${word} user opens the client's address change`,
        `an ${word} user opens the client's address change`,
        `a ${word} opens the client's address change`,
        `an ${word} opens the client's address change`,
      ],
      run: async (ctx) => openAs(ctx, label),
    },
    {
      patterns: [
        `the ${word} user sees the approval action`,
        `the ${word} sees the approval action`,
      ],
      run: async (ctx) => {
        ctx.assert(
          await approveButton(ctx).isVisible(),
          `${label} does not see the approval action`,
        );
      },
    },
    {
      patterns: [
        `the ${word} user does not see the approval action`,
        `the ${word} does not see the approval action`,
      ],
      run: async (ctx) => {
        ctx.assert(!(await approveButton(ctx).isVisible()), `${label} sees the approval action`);
      },
    },
  ]),
  {
    patterns: ['an Advisor submits a valid address in a different state'],
    run: async (ctx) => {
      const s = st(ctx);
      s.proposed = OUT_OF_STATE;
      await setRoleUi(ctx, 'Advisor');
      await ctx.page.goto(ctx.baseUrl + `/clients/${s.clientId}`);
      await ctx.page.getByLabel('Street address').fill(OUT_OF_STATE.line1);
      await ctx.page.getByLabel('City').fill(OUT_OF_STATE.city);
      await ctx.page.getByLabel('State').selectOption(OUT_OF_STATE.state);
      await ctx.page.getByLabel('ZIP', { exact: false }).fill(OUT_OF_STATE.postalCode);
      await ctx.page.getByRole('button', { name: 'Submit address change' }).click();
      await ctx.page
        .getByText(/next required approver/i)
        .first()
        .waitFor();
    },
  },
  {
    patterns: [
      'the confirmation identifies the Supervising Principal as the next required approver',
    ],
    run: async (ctx) => nextApprover(ctx, 'Supervising Principal'),
  },
  {
    patterns: ['the confirmation identifies Tax Operations as the next required approver'],
    run: async (ctx) => nextApprover(ctx, 'Tax Operations'),
  },
  {
    patterns: ['a Supervising Principal opens the client list'],
    run: async (ctx) => {
      await setRoleUi(ctx, 'Supervising Principal');
      await ctx.page.getByRole('table').waitFor();
    },
  },
  {
    patterns: ['the summary indicates that the change is waiting for Tax Operations'],
    run: async (ctx) => {
      const t = await summaryText(ctx);
      ctx.assert(/waiting for Tax Operations/i.test(t), `summary: ${t}`);
    },
  },
  {
    patterns: ['the summary indicates that the change is waiting for the Supervising Principal'],
    run: async (ctx) => {
      const t = await summaryText(ctx);
      ctx.assert(/waiting for (the )?Supervising Principal/i.test(t), `summary: ${t}`);
    },
  },
  {
    patterns: ['the summary does not indicate that the change is waiting for Tax Operations'],
    run: async (ctx) => {
      const t = await summaryText(ctx);
      ctx.assert(!/Tax Operations/i.test(t), `summary: ${t}`);
    },
  },
  {
    patterns: [
      'the summary does not indicate that the change is waiting for the Supervising Principal',
    ],
    run: async (ctx) => {
      const t = await summaryText(ctx);
      ctx.assert(!/Supervising Principal/i.test(t), `summary: ${t}`);
    },
  },
];

function changeSteps(ctx) {
  return ctx.page
    .getByRole('article', { name: new RegExp(st(ctx).changeId) })
    .getByRole('list', { name: 'Progress' });
}
async function currentStage(ctx, name) {
  const current = changeSteps(ctx).locator('li[aria-current="step"]');
  const text = (await current.allTextContents()).join(' | ');
  ctx.assert(text.includes(name), `current stage is "${text}", expected ${name}`);
}
async function historyEntry(ctx, who, role) {
  const items = ctx.page
    .getByRole('article', { name: new RegExp(st(ctx).changeId) })
    .locator('.timeline li');
  const n = await items.count();
  for (let i = 0; i < n; i++) {
    const t = (await items.nth(i).textContent()) || '';
    const hasTime =
      (await items.nth(i).locator('time').count()) > 0 &&
      /\d/.test(await items.nth(i).locator('time').first().textContent());
    if (/Approved/.test(t) && t.includes(who) && t.includes(role) && hasTime) return t;
  }
  return null;
}

async function openAs(ctx, label) {
  await setRoleUi(ctx, label);
  await ctx.page.goto(ctx.baseUrl + `/clients/${st(ctx).clientId}`);
  await ctx.page.getByRole('article', { name: new RegExp(st(ctx).changeId) }).waitFor();
}
function approveButton(ctx) {
  return ctx.page
    .getByRole('article', { name: new RegExp(st(ctx).changeId) })
    .getByRole('button', { name: 'Approve address change' });
}
async function nextApprover(ctx, label) {
  const t = (await ctx.page.getByText(/next required approver|waits for/i).allTextContents()).join(
    ' | ',
  );
  const m =
    t.match(/next required approver is ([^.]*)\./i) || t.match(/waits for ([^.]*?) approval/i);
  ctx.assert(m && m[1].includes(label), `confirmation: ${t}`);
}
async function summaryText(ctx) {
  const stat = ctx.page.locator('.stat').filter({ hasText: 'Address changes to approve' });
  return (await stat.textContent()) || '';
}
