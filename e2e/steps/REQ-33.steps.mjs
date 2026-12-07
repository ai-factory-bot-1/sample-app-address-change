/* eslint-disable -- generated code */
const USERS = {
  ADVISOR: { name: 'Alex Morgan', role: 'ADVISOR' },
  SUPERVISING_PRINCIPAL: { name: 'Priya Shah', role: 'SUPERVISING_PRINCIPAL' },
  TAX_OPERATIONS: { name: 'Tara Nguyen', role: 'TAX_OPERATIONS' },
};
const LABELS = {
  ADVISOR: 'Advisor',
  SUPERVISING_PRINCIPAL: 'Supervising Principal',
  TAX_OPERATIONS: 'Tax Operations',
  OPERATIONS: 'Operations',
};
const CLIENT = 'C-1001'; // NJ
const SAME_STATE = {
  line1: '10 Palmer Square',
  city: 'Princeton',
  state: 'NJ',
  postalCode: '08542',
};
const OTHER_STATE = {
  line1: '350 Fifth Avenue',
  city: 'New York',
  state: 'NY',
  postalCode: '10118',
};

const STATE = new WeakMap();
const st = (ctx) => {
  if (!STATE.has(ctx.page)) STATE.set(ctx.page, { clientId: CLIENT });
  return STATE.get(ctx.page);
};

async function call(ctx, method, path, body) {
  const res = await ctx.page.request.fetch(ctx.baseUrl + '/api' + path, {
    method,
    headers: { 'content-type': 'application/json' },
    data: body,
  });
  let json = null;
  try {
    json = await res.json();
  } catch {}
  return { status: res.status(), body: json };
}
async function getView(ctx) {
  const r = await call(ctx, 'GET', `/clients/${st(ctx).clientId}`);
  ctx.assert(r.status === 200, 'Could not load the client');
  return r.body;
}
async function latest(ctx) {
  return (await getView(ctx)).addressChanges[0];
}
async function propose(ctx, address) {
  const s = st(ctx);
  s.before = (await getView(ctx)).client.effectiveAddress;
  const r = await call(ctx, 'POST', `/clients/${s.clientId}/address-changes`, {
    actor: USERS.ADVISOR,
    proposedAddress: address,
  });
  ctx.assert(r.status === 201, 'Submitting the address change failed: ' + JSON.stringify(r.body));
  s.changeId = r.body.addressChanges[0].id;
  s.proposed = address;
  return r.body;
}
async function approve(ctx, actor) {
  const r = await call(ctx, 'POST', `/address-changes/${st(ctx).changeId}/approve`, { actor });
  st(ctx).last = r;
  return r;
}
async function pendingFirst(ctx) {
  await propose(ctx, OTHER_STATE);
}
async function approvedFirst(ctx) {
  await propose(ctx, OTHER_STATE);
  const r = await approve(ctx, USERS.SUPERVISING_PRINCIPAL);
  ctx.assert(r.status === 200, 'First approval failed: ' + JSON.stringify(r.body));
  st(ctx).firstApprover = USERS.SUPERVISING_PRINCIPAL;
}
async function actAs(ctx, role) {
  await ctx.page.goto(ctx.baseUrl + '/clients');
  await ctx.page.getByLabel('Acting as').selectOption({ label: LABELS[role] });
}
async function openClient(ctx, role) {
  await ctx.page.goto(ctx.baseUrl + `/clients/${st(ctx).clientId}`);
  await ctx.page.getByLabel('Acting as').selectOption({ label: LABELS[role] });
  await ctx.page.getByRole('heading', { level: 1 }).waitFor();
}
const card = (ctx) => ctx.page.getByRole('article', { name: `Address change ${st(ctx).changeId}` });
const stepsOf = (ctx) => card(ctx).getByRole('list', { name: 'Progress' });

async function expectSteps(ctx) {
  const labels = await stepsOf(ctx).locator('.step-label').allTextContents();
  const want = ['Requested', 'Principal approval', 'Tax Operations approval', 'In effect'];
  ctx.assert(
    JSON.stringify(labels.map((l) => l.trim())) === JSON.stringify(want),
    'Steps are: ' + labels.join(', '),
  );
}
const stepItem = (ctx, label) =>
  stepsOf(ctx)
    .locator('li.step')
    .filter({ has: ctx.page.locator('.step-label', { hasText: new RegExp('^' + label + '$') }) });

async function summaryNote(ctx) {
  const stat = ctx.page.locator('.stat').filter({ hasText: 'Address changes to approve' });
  await stat.waitFor();
  return (await stat.locator('.stat-note').textContent()) ?? '';
}
async function viewSummary(ctx, role) {
  await pendingFirst0(ctx);
  await actAs(ctx, role);
}
async function pendingFirst0(ctx) {
  if (!st(ctx).changeId) await pendingFirst(ctx);
}

export default [
  {
    patterns: ['a client with a saved address in one state'],
    run: async (ctx) => {
      const v = await getView(ctx);
      st(ctx).before = v.client.effectiveAddress;
    },
  },
  {
    patterns: ['an Advisor submits a valid address in the same state'],
    run: async (ctx) => {
      await propose(ctx, SAME_STATE);
    },
  },
  {
    patterns: ['an Advisor submits a valid address in a different state'],
    run: async (ctx) => {
      await propose(ctx, OTHER_STATE);
    },
  },
  {
    patterns: ['the change is effective immediately'],
    run: async (ctx) => {
      const c = await latest(ctx);
      ctx.assert(c.status === 'EFFECTIVE', 'Change status is ' + c.status);
    },
  },
  {
    patterns: ['there is no approval step and no flagged documents'],
    run: async (ctx) => {
      const c = await latest(ctx);
      ctx.assert(c.flaggedDocuments.length === 0, 'Documents are flagged');
      ctx.assert(!c.history.some((h) => h.action === 'Approved'), 'There is an approval');
      await openClient(ctx, 'ADVISOR');
      const labels = await stepsOf(ctx).locator('.step-label').allTextContents();
      ctx.assert(!labels.some((l) => /approval/i.test(l)), 'An approval step is shown');
      ctx.assert(
        (await card(ctx).locator('.doc-list li').count()) === 0,
        'Flagged documents are shown',
      );
    },
  },
  {
    patterns: ["the client's effective address is the new address"],
    run: async (ctx) => {
      const v = await getView(ctx);
      ctx.assert(
        JSON.stringify(v.client.effectiveAddress) === JSON.stringify(st(ctx).proposed),
        'Effective address is not the new address',
      );
    },
  },
  {
    patterns: ['the change is held pending approval'],
    run: async (ctx) => {
      const c = await latest(ctx);
      ctx.assert(/PENDING/.test(c.status), 'Change status is ' + c.status);
    },
  },
  {
    patterns: ['the two tax documents are flagged'],
    run: async (ctx) => {
      const c = await latest(ctx);
      ctx.assert(
        c.flaggedDocuments.length === 2,
        'Flagged documents: ' + c.flaggedDocuments.length,
      );
      await openClient(ctx, 'ADVISOR');
      ctx.assert(
        (await card(ctx).locator('.doc-list li').count()) === 2,
        'The card does not show two flagged documents',
      );
    },
  },
  {
    patterns: [
      "the client's current address stays in effect",
      "the client's effective address does not change",
    ],
    run: async (ctx) => {
      const v = await getView(ctx);
      ctx.assert(
        JSON.stringify(v.client.effectiveAddress) === JSON.stringify(st(ctx).before),
        'Effective address changed',
      );
    },
  },
  {
    patterns: [
      'a move to another state is pending its first approval',
      'a move to another state is pending approval',
      'a move to another state has been submitted',
      'an address change is waiting for approval',
    ],
    run: async (ctx) => {
      await pendingFirst(ctx);
    },
  },
  {
    patterns: ['a move to another state has been approved by a Supervising Principal'],
    run: async (ctx) => {
      await approvedFirst(ctx);
    },
  },
  {
    patterns: ['a Supervising Principal approves the change'],
    run: async (ctx) => {
      const r = await approve(ctx, USERS.SUPERVISING_PRINCIPAL);
      ctx.assert(r.status === 200, 'Approval failed: ' + JSON.stringify(r.body));
    },
  },
  {
    patterns: ['a Tax Operations user approves the change'],
    run: async (ctx) => {
      const r = await approve(ctx, USERS.TAX_OPERATIONS);
      ctx.assert(r.status === 200, 'Approval failed: ' + JSON.stringify(r.body));
    },
  },
  {
    patterns: ['the change stays pending waiting for Tax Operations'],
    run: async (ctx) => {
      const c = await latest(ctx);
      ctx.assert(c.status === 'PENDING_TAX_OPS_APPROVAL', 'Change status is ' + c.status);
    },
  },
  {
    patterns: ['the approval is appended to the change history'],
    run: async (ctx) => {
      const c = await latest(ctx);
      const a = c.history.filter((h) => h.action === 'Approved');
      ctx.assert(
        a.length === 1 && c.history.at(-1).action === 'Approved',
        'Approval is not the last history entry',
      );
      ctx.assert(a[0].role === 'SUPERVISING_PRINCIPAL', 'Approval role is ' + a[0].role);
    },
  },
  {
    patterns: ['the proposed address becomes effective'],
    run: async (ctx) => {
      const c = await latest(ctx);
      ctx.assert(c.status === 'EFFECTIVE', 'Change status is ' + c.status);
    },
  },
  {
    patterns: ["the client's effective address is the proposed address"],
    run: async (ctx) => {
      const v = await getView(ctx);
      ctx.assert(
        JSON.stringify(v.client.effectiveAddress) === JSON.stringify(st(ctx).proposed),
        'Effective address is not the proposed address',
      );
    },
  },
  {
    patterns: ['both approvals appear in the change history with name, role and time'],
    run: async (ctx) => {
      const c = await latest(ctx);
      const a = c.history.filter((h) => h.action === 'Approved');
      ctx.assert(a.length === 2, 'Approvals in history: ' + a.length);
      ctx.assert(
        a[0].role === 'SUPERVISING_PRINCIPAL' && a[1].role === 'TAX_OPERATIONS',
        'Approval roles are wrong',
      );
      for (const h of a) ctx.assert(h.actor && h.role && h.at, 'Approval lacks name, role or time');
      await openClient(ctx, 'ADVISOR');
      const text = (await card(ctx).textContent()) ?? '';
      ctx.assert(
        text.includes(USERS.SUPERVISING_PRINCIPAL.name) && text.includes(USERS.TAX_OPERATIONS.name),
        'Card history does not show both approvers',
      );
    },
  },
  {
    patterns: ['earlier history entries are unchanged'],
    run: async (ctx) => {
      const c = await latest(ctx);
      ctx.assert(c.history[0].action === 'Address change requested', 'First entry changed');
      ctx.assert(c.history[1].action === 'Sent for approval', 'Second entry changed');
      ctx.assert(
        c.history[2].action === 'Approved' && c.history[2].role === 'SUPERVISING_PRINCIPAL',
        'First approval entry changed',
      );
    },
  },
  {
    patterns: [
      'the same person who gave the first approval tries to give the second approval as a Tax Operations user',
    ],
    run: async (ctx) => {
      await approve(ctx, { name: USERS.SUPERVISING_PRINCIPAL.name, role: 'TAX_OPERATIONS' });
    },
  },
  {
    patterns: ['the second approval is refused'],
    run: async (ctx) => {
      const r = st(ctx).last;
      ctx.assert(r && r.status >= 400, 'Approval was not refused, status ' + r?.status);
    },
  },
  {
    patterns: ['the change stays pending'],
    run: async (ctx) => {
      const c = await latest(ctx);
      ctx.assert(/^PENDING/.test(c.status), 'Change status is ' + c.status);
    },
  },
  {
    patterns: ['a Tax Operations user tries to give the first approval'],
    run: async (ctx) => {
      await approve(ctx, USERS.TAX_OPERATIONS);
    },
  },
  {
    patterns: ['the approval is refused with a 403 naming the Supervising Principal role needed'],
    run: async (ctx) => {
      const r = st(ctx).last;
      ctx.assert(r.status === 403, 'Status is ' + r.status);
      ctx.assert(
        /Supervising Principal/.test(r.body?.error?.message ?? ''),
        'Message: ' + r.body?.error?.message,
      );
    },
  },
  {
    patterns: ['a Supervising Principal tries to give the second approval'],
    run: async (ctx) => {
      await approve(ctx, { name: 'Another Principal', role: 'SUPERVISING_PRINCIPAL' });
    },
  },
  {
    patterns: ['the approval is refused with a 403 naming the Tax Operations role needed'],
    run: async (ctx) => {
      const r = st(ctx).last;
      ctx.assert(r.status === 403, 'Status is ' + r.status);
      ctx.assert(
        /Tax Operations/.test(r.body?.error?.message ?? ''),
        'Message: ' + r.body?.error?.message,
      );
    },
  },
  {
    patterns: [
      'a user of a role other than the approver needed at that step views the change card',
    ],
    run: async (ctx) => {
      await openClient(ctx, 'TAX_OPERATIONS');
    },
  },
  {
    patterns: ['the change card shows a locked note'],
    run: async (ctx) => {
      const note = card(ctx).locator('.locked');
      ctx.assert((await note.count()) > 0, 'No locked note on the change card');
      ctx.assert(
        /Supervising Principal/.test((await note.first().textContent()) ?? ''),
        'Locked note does not name the role needed',
      );
    },
  },
  {
    patterns: ['the steps are shown'],
    run: async (ctx) => {
      await openClient(ctx, 'ADVISOR');
      await stepsOf(ctx).waitFor();
    },
  },
  {
    patterns: ['the steps are shown on the client page'],
    run: async (ctx) => {
      await openClient(ctx, 'ADVISOR');
      await stepsOf(ctx).waitFor();
    },
  },
  {
    patterns: [
      'the steps are Requested, Principal approval, Tax Operations approval and In effect',
    ],
    run: async (ctx) => {
      await expectSteps(ctx);
    },
  },
  {
    patterns: ['the Principal approval step is current'],
    run: async (ctx) => {
      const cur = await stepItem(ctx, 'Principal approval').getAttribute('aria-current');
      ctx.assert(cur === 'step', 'Principal approval is not current');
    },
  },
  {
    patterns: ['the Tax Operations approval step is current'],
    run: async (ctx) => {
      const cur = await stepItem(ctx, 'Tax Operations approval').getAttribute('aria-current');
      ctx.assert(cur === 'step', 'Tax Operations approval is not current');
    },
  },
  {
    patterns: [
      'the Tax Operations approval step is shown as waiting until the Supervising Principal has approved',
    ],
    run: async (ctx) => {
      const item = stepItem(ctx, 'Tax Operations approval');
      ctx.assert(
        (await item.getAttribute('aria-current')) !== 'step',
        'Tax Operations step is current',
      );
      ctx.assert(
        /waiting/i.test((await item.textContent()) ?? ''),
        'Tax Operations step does not say it is waiting',
      );
    },
  },
  {
    patterns: ['an Advisor is completing the address change form for a client'],
    run: async (ctx) => {
      await openClient(ctx, 'ADVISOR');
    },
  },
  {
    patterns: ['the Advisor picks a state different from the current state'],
    run: async (ctx) => {
      await ctx.page.getByLabel('State', { exact: true }).selectOption('NY');
    },
  },
  {
    patterns: [
      'the hint tells the Advisor the change needs Supervising Principal approval and then Tax Operations approval before it takes effect',
    ],
    run: async (ctx) => {
      const t = (await ctx.page.locator('.route-hint').textContent()) ?? '';
      ctx.assert(
        /Supervising Principal/.test(t) &&
          /Tax Operations/.test(t) &&
          /before it takes effect/.test(t),
        'Hint: ' + t,
      );
      ctx.assert(
        t.indexOf('Supervising Principal') < t.indexOf('Tax Operations'),
        'Hint order wrong: ' + t,
      );
    },
  },
  {
    patterns: ['an Advisor submits a move to another state'],
    run: async (ctx) => {
      await openClient(ctx, 'ADVISOR');
      await ctx.page.getByLabel('Street address').fill(OTHER_STATE.line1);
      await ctx.page.getByLabel('City').fill(OTHER_STATE.city);
      await ctx.page.getByLabel('State', { exact: true }).selectOption(OTHER_STATE.state);
      await ctx.page.getByLabel('ZIP code').fill(OTHER_STATE.postalCode);
      await ctx.page.getByRole('button', { name: 'Submit address change' }).click();
    },
  },
  {
    patterns: ['the submission succeeds'],
    run: async (ctx) => {
      await card(ctx)
        .waitFor()
        .catch(() => {});
      await ctx.page
        .getByRole('article', { name: /Address change AC-/ })
        .first()
        .waitFor();
    },
  },
  {
    patterns: [
      'the page notice says the Supervising Principal and then Tax Operations must approve the change and the current address stays effective until both have approved',
    ],
    run: async (ctx) => {
      const t = (await ctx.page.locator('.notice').first().textContent()) ?? '';
      ctx.assert(/Supervising Principal/.test(t) && /Tax Operations/.test(t), 'Notice: ' + t);
      ctx.assert(
        t.indexOf('Supervising Principal') < t.indexOf('Tax Operations'),
        'Notice order wrong: ' + t,
      );
      ctx.assert(/current address stays effective/i.test(t) && /both/i.test(t), 'Notice: ' + t);
    },
  },
  {
    patterns: ['a Supervising Principal views the Clients summary'],
    run: async (ctx) => {
      await viewSummary(ctx, 'SUPERVISING_PRINCIPAL');
    },
  },
  {
    patterns: ['a Tax Operations user views the Clients summary'],
    run: async (ctx) => {
      await viewSummary(ctx, 'TAX_OPERATIONS');
    },
  },
  {
    patterns: ['an Advisor views the Clients summary'],
    run: async (ctx) => {
      await viewSummary(ctx, 'ADVISOR');
    },
  },
  {
    patterns: ["the address changes to approve note reads 'Waiting for you'"],
    run: async (ctx) => {
      const n = await summaryNote(ctx);
      ctx.assert(n.trim() === 'Waiting for you', 'Note reads: ' + n);
    },
  },
  {
    patterns: ["the address changes to approve note does not show 'Waiting for you'"],
    run: async (ctx) => {
      const n = await summaryNote(ctx);
      ctx.assert(!/Waiting for you/i.test(n), 'Note reads: ' + n);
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
    patterns: ['the user looks at the top bar'],
    run: async (ctx) => {
      await ctx.page.getByLabel('Acting as').waitFor();
    },
  },
  {
    patterns: [
      "the 'Acting as' picker offers Advisor, Supervising Principal, Tax Operations and Operations",
    ],
    run: async (ctx) => {
      const opts = (await ctx.page.getByLabel('Acting as').locator('option').allTextContents()).map(
        (o) => o.trim(),
      );
      const want = ['Advisor', 'Supervising Principal', 'Tax Operations', 'Operations'];
      ctx.assert(JSON.stringify(opts) === JSON.stringify(want), 'Options: ' + opts.join(', '));
    },
  },
  {
    patterns: ["the user selects Tax Operations in the 'Acting as' picker"],
    run: async (ctx) => {
      await ctx.page.goto(ctx.baseUrl + '/clients');
      await ctx.page.getByLabel('Acting as').selectOption({ label: 'Tax Operations' });
    },
  },
  {
    patterns: ['the top bar is shown'],
    run: async (ctx) => {
      await ctx.page.locator('.topbar').waitFor();
    },
  },
  {
    patterns: ["the top bar shows that role's fixed demo user with name and initials"],
    run: async (ctx) => {
      const chip = ctx.page.locator('.topbar .user-chip');
      const t = ((await chip.textContent()) ?? '').replace(/\s+/g, '');
      ctx.assert(t.includes('Tara Nguyen'.replace(/\s+/g, '')), 'User chip: ' + t);
      ctx.assert(t.includes('TN'), 'Initials missing: ' + t);
    },
  },
];
