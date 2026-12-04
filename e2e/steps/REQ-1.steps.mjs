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
    patterns: ['applications exist and no application list filters are active'],
    run: async (ctx) => {
      await openAppList(ctx);
    },
  },
  {
    patterns: ['a user opens the application list'],
    run: async (ctx) => {
      await openAppList(ctx);
      appState(ctx).rows = await readRows(ctx);
    },
  },
  {
    patterns: [
      'the application count next to the filter controls equals the number of applications',
    ],
    run: async (ctx) => {
      const rows = await readRows(ctx);
      await expectCount(ctx, rows.length);
    },
  },
  {
    patterns: ['the count is not displayed as shown versus total'],
    run: async (ctx) => {
      const t = await countText(ctx);
      ctx.assert(!/\bof\b|\//i.test(t), `count shown as shown-versus-total: "${t}"`);
    },
  },
  {
    patterns: ['applications exist and only some match a search term'],
    run: async (ctx) => {
      await seedApps(ctx);
      await openAppList(ctx);
      const rows = await readRows(ctx);
      const term = pickTerm(rows, rows);
      ctx.assert(term, 'no search term matches only some applications');
      Object.assign(appState(ctx), {
        term,
        expected: rows.filter((r) => r.hay.includes(term)).length,
      });
    },
  },
  {
    patterns: ['a user filters the application list by that search term'],
    run: async (ctx) => {
      await setSearch(ctx, appState(ctx).term);
    },
  },
  {
    patterns: [
      'the application count next to the filter controls equals the number of matching applications',
    ],
    run: async (ctx) => {
      await expectCount(ctx, appState(ctx).expected);
    },
  },
  {
    patterns: ['applications exist and only some are in review'],
    run: async (ctx) => {
      await seedApps(ctx);
      await openAppList(ctx);
      const rows = await readRows(ctx);
      const n = rows.filter((r) => r.review).length;
      ctx.assert(n > 0 && n < rows.length, 'applications are not partly in review');
      appState(ctx).expected = n;
      appState(ctx).rows = rows;
    },
  },
  {
    patterns: ['a user filters the application list to applications in review'],
    run: async (ctx) => {
      await setReview(ctx);
    },
  },
  {
    patterns: [
      'the application count next to the filter controls equals the number of applications in review',
    ],
    run: async (ctx) => {
      await expectCount(ctx, appState(ctx).expected);
    },
  },
  {
    patterns: ['only some applications in review match a search term'],
    run: async (ctx) => {
      const rows = appState(ctx).rows.filter((r) => r.review);
      const term = pickTerm(rows, rows);
      ctx.assert(term, 'no search term matches only some in-review applications');
      appState(ctx).term = term;
      appState(ctx).expected = rows.filter((r) => r.hay.includes(term)).length;
    },
  },
  {
    patterns: [
      'a user filters the application list by that search term and to applications in review',
    ],
    run: async (ctx) => {
      await setSearch(ctx, appState(ctx).term);
      await setReview(ctx);
    },
  },
  {
    patterns: [
      'the application count next to the filter controls equals the number matching both filters',
    ],
    run: async (ctx) => {
      await expectCount(ctx, appState(ctx).expected);
    },
  },
  {
    patterns: ['applications exist and none match a search term'],
    run: async (ctx) => {
      await seedApps(ctx);
      await openAppList(ctx);
      appState(ctx).term = 'zzqxjnomatch';
    },
  },
  {
    patterns: ['the application count next to the filter controls is zero'],
    run: async (ctx) => {
      await expectCount(ctx, 0);
    },
  },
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

// ---- REQ-1: application list count ----
let APP = {};
const appState = () => APP;

async function seedApps(ctx) {
  APP = {};
  const mk = (firstName, lastName, accountType) => ({
    actor: USERS.ADVISOR,
    applicant: {
      firstName,
      lastName,
      dateOfBirth: '1990-12-09',
      email: `${firstName}.${lastName}@example.com`.toLowerCase(),
      phone: '555-010-2000',
      address: { line1: '1 Main Street', city: 'Boston', state: 'MA', postalCode: '02108' },
    },
    accountType,
    investmentObjective: 'GROWTH',
    riskTolerance: 'AGGRESSIVE',
  });
  const ids = [];
  for (const a of [
    mk('Grace', 'Hopper', 'ROTH_IRA'),
    mk('Ada', 'Lovelace', 'INDIVIDUAL'),
    mk('Alan', 'Turing', 'INDIVIDUAL'),
  ]) {
    const r = await call(ctx, 'POST', '/api/applications', a);
    ctx.assert(r.status === 201, `could not create application: ${r.status}`);
    ids.push(r.json.application.id);
  }
  for (const id of ids.slice(1)) {
    const r = await call(ctx, 'POST', `/api/applications/${id}/approve`, {
      actor: USERS.OPERATIONS,
    });
    ctx.assert(r.status === 200, `could not approve application: ${r.status}`);
  }
}

async function openAppList(ctx) {
  await ctx.page.goto(ctx.baseUrl + '/applications');
  await ctx.page.getByRole('textbox', { name: 'Filter applications' }).waitFor();
  await ctx.page.locator('table tbody tr').first().waitFor();
}

async function readRows(ctx) {
  return ctx.page.locator('table tbody tr').evaluateAll((trs) =>
    trs.map((tr) => {
      const tds = tr.querySelectorAll('td');
      return {
        hay: [0, 1, 2]
          .map((i) => tds[i]?.textContent || '')
          .join(' ')
          .toLowerCase(),
        review: /awaiting approval/i.test(tds[4]?.textContent || ''),
      };
    }),
  );
}

function pickTerm(rows, pool) {
  const words = new Set();
  for (const r of pool) for (const w of r.hay.split(/[\s@.]+/)) if (w.length > 2) words.add(w);
  for (const w of words) {
    const n = pool.filter((r) => r.hay.includes(w)).length;
    if (n > 0 && n < pool.length) return w;
  }
  return null;
}

async function setSearch(ctx, term) {
  await ctx.page.getByRole('textbox', { name: 'Filter applications' }).fill(term);
}
async function setReview(ctx) {
  await ctx.page
    .getByRole('group', { name: 'Show' })
    .getByRole('button', { name: /In review/ })
    .click();
}
async function countText(ctx) {
  return (await ctx.page.locator('.toolbar-count').textContent()).trim();
}
async function expectCount(ctx, n) {
  const t = await countText(ctx);
  const m = /^(\d+)\b/.exec(t);
  ctx.assert(m && Number(m[1]) === n && !/\bof\b/i.test(t), `expected count ${n}, got "${t}"`);
}
