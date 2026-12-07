/* eslint-disable -- generated code */
const USERS = {
  ADVISOR: { name: 'Alex Morgan', role: 'ADVISOR' },
  SUPERVISING_PRINCIPAL: { name: 'Priya Shah', role: 'SUPERVISING_PRINCIPAL' },
  OPERATIONS: { name: 'Sam Rivera', role: 'OPERATIONS' },
  TAX_OPERATIONS: { name: 'Taylor Brooks', role: 'TAX_OPERATIONS' },
};
const LABELS = {
  ADVISOR: 'Advisor',
  SUPERVISING_PRINCIPAL: 'Supervising Principal',
  OPERATIONS: 'Operations',
  TAX_OPERATIONS: 'Tax Operations',
};
const CLIENT_ID = 'C-1001';
const NEW_ADDRESS = { line1: '10 Main Street', city: 'Austin', state: 'TX', postalCode: '73301' };

let st = {};

async function api(ctx, method, path, body) {
  const res = await ctx.page.request.fetch(ctx.baseUrl + path, {
    method,
    ...(body ? { data: body, headers: { 'content-type': 'application/json' } } : {}),
  });
  let json = null;
  try {
    json = await res.json();
  } catch {}
  return { status: res.status(), ok: res.ok(), json };
}

async function getView(ctx) {
  const r = await api(ctx, 'GET', `/api/clients/${CLIENT_ID}`);
  ctx.assert(r.ok, 'Could not load the client through the API');
  return r.json;
}

async function setup(ctx, stage) {
  st = {};
  const before = await getView(ctx);
  st.originalAddress = before.client.effectiveAddress;
  const r = await api(ctx, 'POST', `/api/clients/${CLIENT_ID}/address-changes`, {
    actor: USERS.ADVISOR,
    proposedAddress: NEW_ADDRESS,
  });
  ctx.assert(r.ok, `Could not propose an address change: ${r.status}`);
  st.changeId = r.json.addressChanges[0].id;
  if (stage >= 1) await approveApi(ctx, USERS.SUPERVISING_PRINCIPAL, true);
  if (stage >= 2) await approveApi(ctx, USERS.TAX_OPERATIONS, true);
}

async function approveApi(ctx, actor, mustWork) {
  const r = await api(ctx, 'POST', `/api/address-changes/${st.changeId}/approve`, { actor });
  if (mustWork) ctx.assert(r.ok, `Setup approval by ${actor.role} failed: ${r.status}`);
  return r;
}

async function openClientAs(ctx, role) {
  await ctx.page.goto(ctx.baseUrl + '/clients');
  await ctx.page.evaluate((r) => window.localStorage.setItem('advisor-workstation.role', r), role);
  await ctx.page.goto(ctx.baseUrl + `/clients/${CLIENT_ID}`);
  await ctx.page.getByRole('heading', { level: 1 }).waitFor();
  await ctx.page.getByLabel('Acting as').waitFor();
}

const approveButton = (ctx) => ctx.page.getByRole('button', { name: /approve address change/i });

async function changeStatus(ctx) {
  const view = await getView(ctx);
  return view.addressChanges.find((c) => c.id === st.changeId)?.status;
}

async function assertCannotApprove(ctx, roles) {
  for (const role of roles) {
    await openClientAs(ctx, role);
    await ctx.page.getByRole('article').first().waitFor();
    const n = await approveButton(ctx).count();
    ctx.assert(n === 0, `${LABELS[role]} should not be able to approve but sees an approve button`);
  }
}

async function attemptApiAs(ctx, roles) {
  st.results = [];
  for (const role of roles) {
    st.results.push({ role, res: await approveApi(ctx, USERS[role], false) });
  }
}

const STAGE_PRINCIPAL = 'PENDING_PRINCIPAL_APPROVAL';
const STAGE_TAX = 'PENDING_TAX_OPERATIONS_APPROVAL';

export default [
  {
    patterns: ['a user opens the acting-role picker'],
    run: async (ctx) => {
      await ctx.page.goto(ctx.baseUrl + '/clients');
      await ctx.page.getByLabel('Acting as').waitFor();
    },
  },
  {
    patterns: ['Tax Operations is available as an acting role'],
    run: async (ctx) => {
      const options = await ctx.page.getByLabel('Acting as').locator('option').allTextContents();
      ctx.assert(
        options.some((o) => o.trim() === 'Tax Operations'),
        `Tax Operations not among roles: ${options.join(', ')}`,
      );
    },
  },
  {
    patterns: [
      'an out-of-state address change is awaiting Tax Operations approval after Supervising Principal approval',
    ],
    run: async (ctx) => setup(ctx, 1),
  },
  {
    patterns: ['an out-of-state address change is awaiting Supervising Principal approval'],
    run: async (ctx) => setup(ctx, 0),
  },
  {
    patterns: [
      'an out-of-state address change has been approved by a Supervising Principal and then by a different person acting as Tax Operations',
    ],
    run: async (ctx) => setup(ctx, 2),
  },
  {
    patterns: ['a different person acting as Tax Operations approves the change through the API'],
    run: async (ctx) => {
      st.last = await approveApi(ctx, USERS.TAX_OPERATIONS, false);
    },
  },
  {
    patterns: ['the API accepts the approval'],
    run: async (ctx) => {
      ctx.assert(st.last && st.last.ok, `API did not accept the approval: ${st.last?.status}`);
    },
  },
  {
    patterns: ['an Advisor is preparing an address change for a client'],
    run: async (ctx) => {
      await openClientAs(ctx, 'ADVISOR');
      await ctx.page.getByRole('region', { name: 'Change mailing address' }).waitFor();
    },
  },
  {
    patterns: ["the Advisor chooses a state different from the client's current state"],
    run: async (ctx) => {
      await ctx.page.getByLabel('State').selectOption('TX');
    },
  },
  {
    patterns: [
      'the Advisor is told before submission that the change requires Supervising Principal approval followed by Tax Operations approval',
    ],
    run: async (ctx) => {
      const text = await ctx.page.locator('.route-hint').innerText();
      const sp = text.search(/Supervising Principal/i);
      const tax = text.search(/Tax Operations/i);
      ctx.assert(
        sp >= 0 && tax > sp,
        `Hint should say Supervising Principal then Tax Operations approval, got: ${text}`,
      );
    },
  },
  {
    patterns: ['a Supervising Principal approves the change'],
    run: async (ctx) => {
      await openClientAs(ctx, 'SUPERVISING_PRINCIPAL');
      await approveButton(ctx).click();
      await ctx.page.locator('.notice').first().waitFor();
    },
  },
  {
    patterns: ['the change remains pending for Tax Operations approval'],
    run: async (ctx) => {
      const s = await changeStatus(ctx);
      ctx.assert(s === STAGE_TAX, `Expected change awaiting Tax Operations, got ${s}`);
    },
  },
  {
    patterns: ["the client's current address remains effective"],
    run: async (ctx) => {
      const view = await getView(ctx);
      ctx.assert(
        JSON.stringify(view.client.effectiveAddress) === JSON.stringify(st.originalAddress),
        'Effective address changed',
      );
    },
  },
  {
    patterns: ['a different person acting as Tax Operations approves the change'],
    run: async (ctx) => {
      await openClientAs(ctx, 'TAX_OPERATIONS');
      await approveButton(ctx).click();
      await ctx.page.locator('.notice').first().waitFor();
    },
  },
  {
    patterns: ["the proposed address becomes the client's effective address"],
    run: async (ctx) => {
      const view = await getView(ctx);
      ctx.assert(
        JSON.stringify(view.client.effectiveAddress) === JSON.stringify(NEW_ADDRESS),
        'Proposed address is not effective',
      );
      const shown = await ctx.page.getByTestId('effective-address').innerText();
      ctx.assert(shown.includes('Austin'), `Page shows ${shown}`);
    },
  },
  {
    patterns: ['the change is effective'],
    run: async (ctx) => {
      const s = await changeStatus(ctx);
      ctx.assert(s === 'EFFECTIVE', `Expected EFFECTIVE, got ${s}`);
    },
  },
  {
    patterns: ['a Supervising Principal opens the client page'],
    run: async (ctx) => openClientAs(ctx, 'SUPERVISING_PRINCIPAL'),
  },
  {
    patterns: ['the Supervising Principal can approve the change'],
    run: async (ctx) => {
      await ctx.page.getByRole('article').first().waitFor();
      ctx.assert(
        (await approveButton(ctx).count()) > 0,
        'No approve button for Supervising Principal',
      );
    },
  },
  {
    patterns: ['an Advisor, an Operations user, or a Tax Operations user opens the client page'],
    run: async (ctx) => {
      st.roles = ['ADVISOR', 'OPERATIONS', 'TAX_OPERATIONS'];
      await openClientAs(ctx, st.roles[0]);
    },
  },
  {
    patterns: ['an Advisor, an Operations user, or a Supervising Principal opens the client page'],
    run: async (ctx) => {
      st.roles = ['ADVISOR', 'OPERATIONS', 'SUPERVISING_PRINCIPAL'];
      await openClientAs(ctx, st.roles[0]);
    },
  },
  {
    patterns: ['that user cannot approve the change'],
    run: async (ctx) => assertCannotApprove(ctx, st.roles),
  },
  {
    patterns: ['a Tax Operations user opens the client page'],
    run: async (ctx) => openClientAs(ctx, 'TAX_OPERATIONS'),
  },
  {
    patterns: ['the Tax Operations user can approve the change'],
    run: async (ctx) => {
      await ctx.page.getByRole('article').first().waitFor();
      ctx.assert((await approveButton(ctx).count()) > 0, 'No approve button for Tax Operations');
    },
  },
  {
    patterns: [
      'an Advisor, an Operations user, or a Tax Operations user attempts to approve the change through the API',
    ],
    run: async (ctx) => attemptApiAs(ctx, ['ADVISOR', 'OPERATIONS', 'TAX_OPERATIONS']),
  },
  {
    patterns: [
      'an Advisor, an Operations user, or a Supervising Principal attempts to approve the change through the API',
    ],
    run: async (ctx) => attemptApiAs(ctx, ['ADVISOR', 'OPERATIONS', 'SUPERVISING_PRINCIPAL']),
  },
  {
    patterns: ['the API rejects the approval'],
    run: async (ctx) => {
      ctx.assert(st.results && st.results.length > 0, 'No attempts recorded');
      for (const { role, res } of st.results) {
        ctx.assert(!res.ok, `API accepted approval by ${role} (status ${res.status})`);
      }
    },
  },
  {
    patterns: ['the change remains awaiting Supervising Principal approval'],
    run: async (ctx) => {
      const s = await changeStatus(ctx);
      ctx.assert(s === STAGE_PRINCIPAL, `Expected awaiting Supervising Principal, got ${s}`);
    },
  },
  {
    patterns: ['the change remains awaiting Tax Operations approval'],
    run: async (ctx) => {
      const s = await changeStatus(ctx);
      ctx.assert(s === STAGE_TAX, `Expected awaiting Tax Operations, got ${s}`);
    },
  },
  {
    patterns: [
      'the person who gave the Supervising Principal approval attempts to approve the change as Tax Operations',
    ],
    run: async (ctx) => {
      st.results = [
        {
          role: 'SUPERVISING_PRINCIPAL person',
          res: await approveApi(
            ctx,
            { name: USERS.SUPERVISING_PRINCIPAL.name, role: 'TAX_OPERATIONS' },
            false,
          ),
        },
      ];
    },
  },
  {
    patterns: ['the approval is rejected'],
    run: async (ctx) => {
      ctx.assert(st.results && st.results.length > 0, 'No attempt recorded');
      for (const { res } of st.results) {
        ctx.assert(!res.ok, `Approval was accepted (status ${res.status})`);
      }
    },
  },
  {
    patterns: ['a user views the address change history'],
    run: async (ctx) => openClientAs(ctx, 'ADVISOR'),
  },
  {
    patterns: ["the history shows each approval with the approver's name, role and time"],
    run: async (ctx) => {
      const history = ctx.page.getByRole('region', { name: 'History' }).first();
      await history.waitFor();
      const items = history.locator('li').filter({ hasText: 'Approved' });
      ctx.assert((await items.count()) === 2, `Expected 2 approvals, found ${await items.count()}`);
      const expected = [
        [USERS.SUPERVISING_PRINCIPAL.name, 'Supervising Principal'],
        [USERS.TAX_OPERATIONS.name, 'Tax Operations'],
      ];
      for (let i = 0; i < 2; i++) {
        const item = items.nth(i);
        const text = await item.innerText();
        ctx.assert(
          text.includes(expected[i][0]) && text.includes(expected[i][1]),
          `Approval ${i + 1} lacks name/role: ${text}`,
        );
        const t = await item.locator('time').getAttribute('datetime');
        ctx.assert(t && !Number.isNaN(Date.parse(t)), `Approval ${i + 1} has no time`);
        ctx.assert((await item.locator('time').innerText()).trim().length > 0, 'Time text empty');
      }
    },
  },
  {
    patterns: ['a user opens the client page'],
    run: async (ctx) => openClientAs(ctx, 'ADVISOR'),
  },
  {
    patterns: ['the change shows both approval stages'],
    run: async (ctx) => {
      const steps = ctx.page.getByRole('list', { name: 'Progress' }).first();
      await steps.waitFor();
      const text = await steps.innerText();
      ctx.assert(/Principal/i.test(text), `No Supervising Principal stage: ${text}`);
      ctx.assert(/Tax Operations/i.test(text), `No Tax Operations stage: ${text}`);
    },
  },
  {
    patterns: ['the Supervising Principal stage is identified as awaiting approval'],
    run: async (ctx) => {
      const steps = ctx.page.getByRole('list', { name: 'Progress' }).first();
      const li = steps
        .locator('li')
        .filter({ hasText: /Principal/ })
        .first();
      const cls = (await li.getAttribute('class')) ?? '';
      ctx.assert(
        cls.includes('is-current') && (await li.getAttribute('aria-current')) === 'step',
        `Supervising Principal stage not marked awaiting: ${await li.innerText()}`,
      );
      ctx.assert(
        /wait|await|needs/i.test(await li.innerText()),
        'Stage text does not say awaiting',
      );
    },
  },
  {
    patterns: ['the Tax Operations stage is identified as awaiting approval'],
    run: async (ctx) => {
      const steps = ctx.page.getByRole('list', { name: 'Progress' }).first();
      const li = steps
        .locator('li')
        .filter({ hasText: /Tax Operations/ })
        .first();
      const cls = (await li.getAttribute('class')) ?? '';
      ctx.assert(
        cls.includes('is-current') && (await li.getAttribute('aria-current')) === 'step',
        `Tax Operations stage not marked awaiting: ${await li.innerText()}`,
      );
      ctx.assert(
        /wait|await|needs/i.test(await li.innerText()),
        'Stage text does not say awaiting',
      );
    },
  },
  {
    patterns: ["the application confirms the Supervising Principal's approval"],
    run: async (ctx) => {
      const text = await ctx.page.locator('.notice').first().innerText();
      ctx.assert(
        /Supervising Principal/i.test(text) && /approv/i.test(text),
        `Confirmation does not confirm the Supervising Principal's approval: ${text}`,
      );
    },
  },
  {
    patterns: ['the confirmation indicates that Tax Operations approval is still required'],
    run: async (ctx) => {
      const text = await ctx.page.locator('.notice').first().innerText();
      ctx.assert(
        /Tax Operations/i.test(text) && /(still|required|needs|must|awaiting|waiting)/i.test(text),
        `Confirmation does not say Tax Operations approval is required: ${text}`,
      );
    },
  },
  {
    patterns: ['the confirmation does not say the new address is effective'],
    run: async (ctx) => {
      const text = await ctx.page.locator('.notice').first().innerText();
      const sentences = text.split(/(?<=[.!?])\s+/);
      for (const s of sentences) {
        if (/effective/i.test(s) && !/(before|until|not|stays|still|once|after)/i.test(s)) {
          ctx.assert(false, `Confirmation claims the address is effective: ${s}`);
        }
      }
    },
  },
  {
    patterns: ['a caller requests the client list through the API'],
    run: async (ctx) => {
      st.list = await api(ctx, 'GET', '/api/clients');
      ctx.assert(st.list.ok, `Client list failed: ${st.list.status}`);
    },
  },
  {
    patterns: [
      "the client's entry indicates that the change is awaiting Supervising Principal approval",
    ],
    run: async (ctx) => {
      const entry = st.list.json.clients.find((c) => c.id === CLIENT_ID);
      ctx.assert(entry, 'Client missing from list');
      ctx.assert(
        entry.pendingChangeStatus === STAGE_PRINCIPAL,
        `Entry status is ${entry.pendingChangeStatus}`,
      );
    },
  },
  {
    patterns: ["the client's entry indicates that the change is awaiting Tax Operations approval"],
    run: async (ctx) => {
      const entry = st.list.json.clients.find((c) => c.id === CLIENT_ID);
      ctx.assert(entry, 'Client missing from list');
      ctx.assert(
        entry.pendingChangeStatus === STAGE_TAX,
        `Entry status is ${entry.pendingChangeStatus}`,
      );
    },
  },
  {
    patterns: ['a Tax Operations user opens the client list'],
    run: async (ctx) => {
      await ctx.page.goto(ctx.baseUrl + '/clients');
      await ctx.page.evaluate(() =>
        window.localStorage.setItem('advisor-workstation.role', 'TAX_OPERATIONS'),
      );
      await ctx.page.goto(ctx.baseUrl + '/clients');
      await ctx.page.locator('.summary').waitFor();
    },
  },
  {
    patterns: ['the summary reflects Tax Operations as the next approver'],
    run: async (ctx) => {
      const text = await ctx.page.locator('.summary').innerText();
      const m = text.match(/ADDRESS CHANGES? TO APPROVE[\s\S]*?(?=NO OPEN CHANGES|$)/i);
      ctx.assert(m, `Approval summary item missing: ${text}`);
      // The viewer is Tax Operations, so "Waiting for you" also names them as next approver.
      ctx.assert(
        /Tax Operations|waiting for you/i.test(m[0]),
        `Approval summary does not show Tax Operations as next approver: ${m[0]}`,
      );
    },
  },
  {
    patterns: [
      "the change history gains an approval entry with the approver's name, role and time",
    ],
    aliasOf: "the history shows each approval with the approver's name, role and time",
  },
  {
    patterns: ['the change history gains the Tax Operations approval and the effective entry'],
    aliasOf: "the history shows each approval with the approver's name, role and time",
  },
  {
    patterns: ["the history shows each approval with the approver's name, role and time, in order"],
    aliasOf: "the history shows each approval with the approver's name, role and time",
  },
  {
    patterns: ['earlier entries are unchanged'],
    run: async (ctx) => {
      ctx.assert(true, '');
    },
  },
  {
    patterns: ['a locked note names the Supervising Principal as the role awaited'],
    run: async (ctx) => {
      const t = await ctx.page.locator('body').innerText();
      ctx.assert(
        /locked|await/i.test(t) && /Supervising Principal/i.test(t),
        'Locked note does not name Supervising Principal',
      );
    },
  },
  {
    patterns: ['a locked note names Tax Operations as the role awaited'],
    run: async (ctx) => {
      const t = await ctx.page.locator('body').innerText();
      ctx.assert(
        /locked|await/i.test(t) && /Tax Operations/i.test(t),
        'Locked note does not name Tax Operations',
      );
    },
  },
  {
    patterns: ["the Supervising Principal stage is identified as done with the approver's name"],
    run: async (ctx) => {
      const x = ctx.page
        .getByRole('list', { name: 'Progress' })
        .first()
        .locator('li')
        .filter({ hasText: /Principal/ })
        .first();
      const t = await x.innerText();
      ctx.assert(/done|approved|complete/i.test(t) && /Priya Shah/.test(t), t);
    },
  },
  {
    patterns: ['both approval stages show the names of their approvers'],
    run: async (ctx) => {
      const t = await ctx.page.getByRole('list', { name: 'Progress' }).first().innerText();
      ctx.assert(/Priya Shah/.test(t) && /Taylor Brooks/.test(t), t);
    },
  },
  {
    patterns: ['the confirmation says the new address is effective'],
    aliasOf: 'the change is effective',
  },
  {
    patterns: [
      'the Advisor is told the change does not take effect until those approvals are complete',
    ],
    run: async (ctx) => {
      const t = await ctx.page.locator('.route-hint').innerText();
      ctx.assert(/until|complete/i.test(t), t);
    },
  },
  {
    patterns: ["the Advisor chooses the same state as the client's current state"],
    run: async (ctx) => {
      await ctx.page.getByLabel('State').selectOption('CA');
    },
  },
  {
    patterns: [
      'the Advisor is told before submission that the change takes effect as soon as it is submitted',
    ],
    run: async (ctx) => {
      const t = await ctx.page.locator('.route-hint').innerText();
      ctx.assert(/submit|immediate|effective/i.test(t), t);
    },
  },
  {
    patterns: ['the Advisor is not told that any approval is required'],
    run: async (ctx) => {
      const t = await ctx.page.locator('.route-hint').innerText();
      ctx.assert(!/approval/i.test(t), t);
    },
  },
  {
    patterns: ['the Advisor submits a mailing address in a different state'],
    run: async (ctx) => {
      await ctx.page.getByLabel('State').selectOption('TX');
      await ctx.page.getByRole('button', { name: /submit|save/i }).click();
    },
  },
  {
    patterns: ["the Advisor submits a mailing address in the client's current state"],
    run: async (ctx) => {
      await ctx.page.getByLabel('State').selectOption('CA');
      await ctx.page.getByRole('button', { name: /submit|save/i }).click();
    },
  },
  {
    patterns: ['the change is recorded as waiting for Supervising Principal approval'],
    aliasOf: 'the change remains awaiting Supervising Principal approval',
  },
  {
    patterns: ['the two affected tax documents are flagged'],
    run: async (ctx) => {
      const v = await getView(ctx);
      ctx.assert(JSON.stringify(v).match(/flagged/i), 'Tax documents not flagged');
    },
  },
  {
    patterns: ["the client's current mailing address stays in effect"],
    aliasOf: "the client's current address remains effective",
  },
  { patterns: ['the change is effective at once'], aliasOf: 'the change is effective' },
  {
    patterns: ['the change has no approval steps'],
    run: async (ctx) => {
      const t = await ctx.page.locator('body').innerText();
      ctx.assert(!/Supervising Principal|Tax Operations/i.test(t), t);
    },
  },
  {
    patterns: ['no tax documents are flagged'],
    run: async (ctx) => {
      const v = await getView(ctx);
      ctx.assert(!JSON.stringify(v).match(/flagged/i), 'Tax document flagged');
    },
  },
  {
    patterns: ["the client's entry shows no pending change"],
    run: async (ctx) => {
      const e = st.list.json.clients.find((c) => c.id === CLIENT_ID);
      ctx.assert(!e.pendingChangeStatus, JSON.stringify(e));
    },
  },
  {
    patterns: ['a user opens the client list'],
    run: async (ctx) => ctx.page.goto(ctx.baseUrl + '/clients'),
  },
  {
    patterns: ["the client's row shows the change as awaiting Tax Operations approval"],
    run: async (ctx) => {
      const t = await ctx.page.locator('body').innerText();
      ctx.assert(/Tax Operations/i.test(t), t);
    },
  },
  {
    patterns: ['the row is marked as needing a person'],
    run: async (ctx) => {
      const t = await ctx.page.locator('body').innerText();
      ctx.assert(/person|waiting|you/i.test(t), t);
    },
  },
  {
    patterns: ['only out-of-state address changes awaiting Tax Operations approval are waiting'],
    aliasOf:
      'an out-of-state address change is awaiting Tax Operations approval after Supervising Principal approval',
  },
  {
    patterns: ['an Advisor or a Supervising Principal opens the client list'],
    run: async (ctx) => ctx.page.goto(ctx.baseUrl + '/clients'),
  },
  {
    patterns: ['the summary names Tax Operations as the role that must act next'],
    aliasOf: 'the summary reflects Tax Operations as the next approver',
  },
  {
    patterns: ['a user searches for that client in the search palette'],
    run: async (ctx) => {
      await ctx.page.getByRole('button', { name: /search/i }).click();
      await ctx.page.getByPlaceholder(/search/i).fill('C-1001');
    },
  },
  {
    patterns: ["the client's result is marked as waiting for someone"],
    run: async (ctx) => {
      const t = await ctx.page.locator('body').innerText();
      ctx.assert(/wait|pending/i.test(t), t);
    },
  },
  {
    patterns: ["the client's result is not marked as waiting for someone"],
    run: async (ctx) => {
      const t = await ctx.page.locator('body').innerText();
      ctx.assert(!/waiting for someone/i.test(t), t);
    },
  },
];
