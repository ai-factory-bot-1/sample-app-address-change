/* eslint-disable -- generated code */
const CLIENT = 'C-1001';
const USERS = {
  ADVISOR: { name: 'Alex Morgan', role: 'ADVISOR' },
  SUPERVISING_PRINCIPAL: { name: 'Priya Shah', role: 'SUPERVISING_PRINCIPAL' },
  OPERATIONS: { name: 'Sam Rivera', role: 'OPERATIONS' },
  TAX_OPERATIONS: { name: 'Taylor Brooks', role: 'TAX_OPERATIONS' },
};
const OUT = { line1: '10 Broadway', city: 'New York', state: 'NY', postalCode: '10004' };
const SAME = {
  line1: '99 Witherspoon Street',
  city: 'Princeton',
  state: 'NJ',
  postalCode: '08542',
};
const ROLE_LABEL = {
  ADVISOR: 'Advisor',
  SUPERVISING_PRINCIPAL: 'Supervising Principal',
  OPERATIONS: 'Operations',
  TAX_OPERATIONS: 'Tax Operations',
};

const st = (ctx) => (ctx.s ??= { role: 'ADVISOR' });

async function api(ctx, method, path, data) {
  const res = await ctx.page.request.fetch(ctx.baseUrl + path, {
    method,
    data,
    headers: { 'content-type': 'application/json' },
  });
  let body = null;
  try {
    body = await res.json();
  } catch {}
  return { status: res.status(), body };
}

async function setRole(ctx, role) {
  const s = st(ctx);
  s.role = role;
  await ctx.page.goto(ctx.baseUrl + '/clients');
  await ctx.page.evaluate((r) => window.localStorage.setItem('advisor-workstation.role', r), role);
}

async function openClient(ctx, role) {
  const s = st(ctx);
  await setRole(ctx, role ?? s.role);
  await ctx.page.goto(ctx.baseUrl + '/clients/' + CLIENT);
  await ctx.page.getByTestId('effective-address').waitFor();
}

async function view(ctx) {
  const r = await api(ctx, 'GET', '/api/clients/' + CLIENT);
  ctx.assert(r.status === 200, 'Could not load the client');
  return r.body;
}

async function currentAddressText(ctx) {
  const v = await view(ctx);
  const a = v.client.effectiveAddress;
  return a;
}

async function begin(ctx) {
  const s = st(ctx);
  s.before = await currentAddressText(ctx);
}

async function propose(ctx, address, role = 'ADVISOR') {
  const r = await api(ctx, 'POST', `/api/clients/${CLIENT}/address-changes`, {
    actor: USERS[role],
    proposedAddress: address,
  });
  ctx.assert(r.status === 201, 'Proposing the address change failed: ' + r.status);
  const s = st(ctx);
  s.changeId = r.body.addressChanges[0].id;
  s.proposed = address;
}

async function approve(ctx, actor) {
  const s = st(ctx);
  const r = await api(ctx, 'POST', `/api/address-changes/${s.changeId}/approve`, { actor });
  s.lastRes = r;
  return r;
}

async function waitingFirst(ctx) {
  await begin(ctx);
  await propose(ctx, OUT);
}

async function afterFirst(ctx) {
  await waitingFirst(ctx);
  const r = await approve(ctx, USERS.SUPERVISING_PRINCIPAL);
  ctx.assert(r.status === 200, 'First approval failed: ' + r.status);
}

async function afterBoth(ctx) {
  await afterFirst(ctx);
  const r = await approve(ctx, USERS.TAX_OPERATIONS);
  ctx.assert(r.status === 200, 'Second approval failed: ' + r.status);
}

async function getChange(ctx) {
  const v = await view(ctx);
  const c = v.addressChanges.find((x) => x.id === st(ctx).changeId) ?? v.addressChanges[0];
  ctx.assert(c, 'No address change found');
  return c;
}

function card(ctx) {
  return ctx.page.locator('article[aria-label^="Address change AC-"]').first();
}

async function showCard(ctx) {
  await openClient(ctx);
  await card(ctx).waitFor();
}

async function submitForm(ctx, address) {
  await openClient(ctx, 'ADVISOR');
  const p = ctx.page;
  await p.getByLabel('Street address').fill(address.line1);
  await p.getByLabel('City').fill(address.city);
  await p.getByLabel('State').selectOption(address.state);
  await p.getByLabel('ZIP code').fill(address.postalCode);
  st(ctx).proposed = address;
  await p.getByRole('button', { name: 'Submit address change' }).click();
}

async function assertUnchanged(ctx) {
  const v = await view(ctx);
  const b = st(ctx).before;
  ctx.assert(
    JSON.stringify(v.client.effectiveAddress) === JSON.stringify(b),
    "The client's mailing address changed",
  );
}

async function summaryNote(ctx) {
  await ctx.page.goto(ctx.baseUrl + '/clients');
  const stat = ctx.page
    .locator('.stat')
    .filter({ has: ctx.page.locator('dt', { hasText: 'Address changes to approve' }) });
  await stat.waitFor();
  return (await stat.locator('.stat-note').innerText()).trim();
}

async function assertSteps(ctx) {
  const labels = (await card(ctx).locator('.steps .step-label').allInnerTexts()).map((t) =>
    t.trim(),
  );
  ctx.assert(
    JSON.stringify(labels) ===
      JSON.stringify(['Requested', 'Principal approval', 'Tax Operations approval', 'In effect']),
    'Steps were: ' + labels.join(', '),
  );
}

async function assertCurrentStep(ctx, label) {
  const cur = card(ctx).locator('.steps .step[aria-current="step"]');
  ctx.assert((await cur.count()) === 1, 'Expected exactly one current step');
  const text = await cur.innerText();
  ctx.assert(text.includes(label), `Current step is "${text}", expected ${label}`);
  ctx.assert(
    /waiting|needs you/i.test(text),
    `Current step does not say it waits for a person: ${text}`,
  );
}

const refused = (ctx) => {
  const r = st(ctx).lastRes;
  ctx.assert(r, 'No approval attempt was made');
  ctx.assert(r.status === 403 || r.status === 409, 'Approval was not refused, status ' + r.status);
};

export default [
  {
    patterns: ['a client has a current mailing address'],
    run: async (ctx) => {
      await begin(ctx);
    },
  },
  {
    patterns: ['an Advisor user submits a new mailing address in a different state'],
    run: async (ctx) => {
      await begin(ctx);
      await submitForm(ctx, OUT);
      await ctx.page
        .getByText(/Supervising Principal and then Tax Operations must approve/)
        .waitFor();
    },
  },
  {
    patterns: ['an Advisor user submits a new mailing address in the same state'],
    run: async (ctx) => {
      await begin(ctx);
      await submitForm(ctx, SAME);
      await ctx.page.getByText('The new address is effective.').first().waitFor();
    },
  },
  {
    patterns: ['the change is waiting for approval', 'the change is still waiting for approval'],
    run: async (ctx) => {
      const c = await getChange(ctx);
      ctx.assert(c.status !== 'EFFECTIVE', 'Change is not waiting for approval: ' + c.status);
      await showCard(ctx);
      ctx.assert(
        /waiting/i.test(await card(ctx).innerText()),
        'The change card does not say it is waiting for approval',
      );
    },
  },
  {
    patterns: ['two tax documents are flagged'],
    run: async (ctx) => {
      await showCard(ctx);
      const n = await card(ctx).locator('.doc-list li').count();
      ctx.assert(n === 2, `Expected 2 flagged tax documents, found ${n}`);
    },
  },
  {
    patterns: [
      "the client's current mailing address stays in effect",
      'the proposed address does not become effective',
      'the change has not become effective',
    ],
    run: async (ctx) => {
      const v = await view(ctx);
      const a = v.client.effectiveAddress;
      const s = st(ctx);
      if (s.proposed)
        ctx.assert(
          JSON.stringify(a) !== JSON.stringify({ ...s.proposed, state: s.proposed.state }) ||
            JSON.stringify(a) === JSON.stringify(s.before),
          'The proposed address became effective',
        );
      ctx.assert(JSON.stringify(a) === JSON.stringify(s.before), 'The current address changed');
      const shown = await ctx.page.getByTestId('effective-address').count();
      if (shown) {
        const t = await ctx.page.getByTestId('effective-address').innerText();
        ctx.assert(t.includes(s.before.line1), 'Page does not show the current address');
      }
    },
  },
  {
    patterns: ['an out-of-state address change has been approved by a Supervising Principal user'],
    run: afterFirst,
  },
  {
    patterns: ['a Supervising Principal user has approved an out-of-state address change'],
    run: afterFirst,
  },
  {
    patterns: ['a Tax Operations user approves the change'],
    run: async (ctx) => {
      await openClient(ctx, 'TAX_OPERATIONS');
      await card(ctx).getByRole('button', { name: 'Approve address change' }).click();
      await ctx.page.getByText('Approved. The new address is effective.').waitFor();
    },
  },
  {
    patterns: ["the proposed address becomes the client's effective address"],
    run: async (ctx) => {
      const v = await view(ctx);
      const p = st(ctx).proposed;
      ctx.assert(
        JSON.stringify(v.client.effectiveAddress) === JSON.stringify(p),
        'The proposed address is not effective',
      );
    },
  },
  {
    patterns: ['an out-of-state address change is waiting for its first approval'],
    run: waitingFirst,
  },
  {
    patterns: ['a Supervising Principal user gives the first approval'],
    run: async (ctx) => {
      await openClient(ctx, 'SUPERVISING_PRINCIPAL');
      await card(ctx).getByRole('button', { name: 'Approve address change' }).click();
      await ctx.page.getByText(/Approved\. The change now waits for/).waitFor();
    },
  },
  {
    patterns: [
      'an out-of-state address change has been approved by a Supervising Principal user and then by a Tax Operations user',
    ],
    run: afterBoth,
  },
  {
    patterns: ['the change history is viewed'],
    run: showCard,
  },
  {
    patterns: [
      'the history shows the request, then sent for approval, then the Supervising Principal approval, then the Tax Operations approval, then address effective',
    ],
    run: async (ctx) => {
      const actions = (await card(ctx).locator('.timeline li .timeline-hd b').allInnerTexts()).map(
        (t) => t.trim(),
      );
      ctx.assert(actions.length === 5, 'Expected 5 history entries, found: ' + actions.join(' | '));
      const [a, b, c, d, e] = actions;
      ctx.assert(/request/i.test(a), 'First entry: ' + a);
      ctx.assert(/sent for approval/i.test(b), 'Second entry: ' + b);
      ctx.assert(/approv/i.test(c), 'Third entry: ' + c);
      ctx.assert(/approv/i.test(d), 'Fourth entry: ' + d);
      ctx.assert(/effective/i.test(e), 'Fifth entry: ' + e);
      const items = card(ctx).locator('.timeline li');
      const t3 = await items.nth(2).innerText();
      const t4 = await items.nth(3).innerText();
      ctx.assert(
        t3.includes('Supervising Principal'),
        'Third entry is not the Supervising Principal approval',
      );
      ctx.assert(t4.includes('Tax Operations'), 'Fourth entry is not the Tax Operations approval');
    },
  },
  {
    patterns: ["each approval shows the approver's name, role and time"],
    run: async (ctx) => {
      const items = card(ctx).locator('.timeline li');
      for (const [i, user] of [
        [2, USERS.SUPERVISING_PRINCIPAL],
        [3, USERS.TAX_OPERATIONS],
      ]) {
        const li = items.nth(i);
        const t = await li.innerText();
        ctx.assert(t.includes(user.name), `Entry ${i + 1} lacks the name ${user.name}`);
        ctx.assert(t.includes(ROLE_LABEL[user.role]), `Entry ${i + 1} lacks the role`);
        ctx.assert(
          (await li.locator('time[datetime]').count()) === 1,
          `Entry ${i + 1} lacks a time`,
        );
        ctx.assert(
          (await li.locator('time').innerText()).trim().length > 0,
          `Entry ${i + 1} time is empty`,
        );
      }
    },
  },
  {
    patterns: ['earlier history entries are unchanged'],
    run: async (ctx) => {
      const c = await getChange(ctx);
      const first = c.history[0];
      const second = c.history[1];
      ctx.assert(first.action === 'Address change requested', 'Request entry was altered');
      ctx.assert(second.action === 'Sent for approval', 'Sent for approval entry was altered');
      const items = card(ctx).locator('.timeline li');
      const t1 = await items.nth(0).innerText();
      ctx.assert(t1.includes(first.actor), 'Request entry no longer shows the requester');
      ctx.assert(c.history.length === 5, 'History length changed');
    },
  },
  {
    patterns: ['the change is viewed', 'the change card is shown'],
    run: showCard,
  },
  {
    patterns: [
      'an out-of-state address change has not yet been approved by a Supervising Principal user',
    ],
    run: waitingFirst,
  },
  {
    patterns: ['a Tax Operations user tries to approve the change'],
    run: async (ctx) => {
      await approve(ctx, USERS.TAX_OPERATIONS);
    },
  },
  {
    patterns: ['the approval is refused', 'the second approval is refused'],
    run: async (ctx) => refused(ctx),
  },
  {
    patterns: ['a person has given the first approval of an out-of-state address change'],
    run: afterFirst,
  },
  {
    patterns: ['the same person tries to give the second approval'],
    run: async (ctx) => {
      await approve(ctx, { name: USERS.SUPERVISING_PRINCIPAL.name, role: 'TAX_OPERATIONS' });
    },
  },
  {
    patterns: ['the change is still waiting for its second approval'],
    run: async (ctx) => {
      const c = await getChange(ctx);
      ctx.assert(c.status === 'PENDING_TAX_APPROVAL', 'Change status is ' + c.status);
      await showCard(ctx);
      const t = await card(ctx).innerText();
      ctx.assert(
        /Tax Operations/.test(t) && /waiting/i.test(t),
        'Card does not show waiting for Tax Operations',
      );
    },
  },
  {
    patterns: [
      'a user who is not a Supervising Principal tries to approve the change at the first stage',
    ],
    run: async (ctx) => {
      await approve(ctx, USERS.ADVISOR);
    },
  },
  {
    patterns: [
      'the change card names the Supervising Principal as the role that must approve next',
    ],
    run: async (ctx) => {
      await showCard(ctx);
      const t = await card(ctx).innerText();
      ctx.assert(
        t.includes('Supervising Principal'),
        'Card does not name the Supervising Principal',
      );
    },
  },
  {
    patterns: [
      'an out-of-state address change has been approved by a Supervising Principal user and is waiting for its second approval',
    ],
    run: afterFirst,
  },
  {
    patterns: [
      'a user who is not a Tax Operations user tries to approve the change at the second stage',
    ],
    run: async (ctx) => {
      await approve(ctx, USERS.ADVISOR);
    },
  },
  {
    patterns: ['the change card names Tax Operations as the role that must approve next'],
    run: async (ctx) => {
      await showCard(ctx);
      const t = await card(ctx).innerText();
      ctx.assert(t.includes('Tax Operations'), 'Card does not name Tax Operations');
    },
  },
  {
    patterns: [
      'an out-of-state address change is waiting for its first approval and an Advisor user is viewing the change card',
    ],
    run: async (ctx) => {
      await waitingFirst(ctx);
      st(ctx).role = 'ADVISOR';
    },
  },
  {
    patterns: [
      'an out-of-state address change has been approved by a Supervising Principal user and an Advisor user is viewing the change card',
    ],
    run: async (ctx) => {
      await afterFirst(ctx);
      st(ctx).role = 'ADVISOR';
    },
  },
  {
    patterns: ['a locked note names the Supervising Principal as the role that must approve next'],
    run: async (ctx) => {
      const n = card(ctx).locator('.locked');
      ctx.assert((await n.count()) === 1, 'No locked note on the change card');
      ctx.assert(
        (await n.innerText()).includes('Supervising Principal'),
        'Locked note does not name the Supervising Principal',
      );
    },
  },
  {
    patterns: ['a locked note names Tax Operations as the role that must approve next'],
    run: async (ctx) => {
      const n = card(ctx).locator('.locked');
      ctx.assert((await n.count()) === 1, 'No locked note on the change card');
      ctx.assert(
        (await n.innerText()).includes('Tax Operations'),
        'Locked note does not name Tax Operations',
      );
    },
  },
  {
    patterns: [
      'the steps are Requested, Principal approval, Tax Operations approval and In effect',
    ],
    run: assertSteps,
  },
  {
    patterns: ['Principal approval is marked as the current step waiting for a person'],
    run: (ctx) => assertCurrentStep(ctx, 'Principal approval'),
  },
  {
    patterns: ['Tax Operations approval is marked as the current step waiting for a person'],
    run: (ctx) => assertCurrentStep(ctx, 'Tax Operations approval'),
  },
  {
    patterns: ['an Advisor user is completing an address change form for a client'],
    run: async (ctx) => {
      await begin(ctx);
      await openClient(ctx, 'ADVISOR');
      await ctx.page.getByLabel('Street address').waitFor();
    },
  },
  {
    patterns: ['the Advisor user enters a mailing address in a different state'],
    run: async (ctx) => {
      const p = ctx.page;
      await p.getByLabel('Street address').fill(OUT.line1);
      await p.getByLabel('City').fill(OUT.city);
      await p.getByLabel('State').selectOption(OUT.state);
      await p.getByLabel('ZIP code').fill(OUT.postalCode);
    },
  },
  {
    patterns: [
      'the form shows the change needs approval from a Supervising Principal and then from Tax Operations',
    ],
    run: async (ctx) => {
      const hint = ctx.page.locator('.route-hint');
      const t = await hint.innerText();
      ctx.assert(
        /Supervising Principal/.test(t) &&
          /Tax Operations/.test(t) &&
          t.indexOf('Supervising Principal') < t.indexOf('Tax Operations'),
        'Form hint does not name the Supervising Principal then Tax Operations: ' + t,
      );
    },
  },
  {
    patterns: ['the submission succeeds'],
    run: async (ctx) => {
      const v = await view(ctx);
      ctx.assert(v.addressChanges.length > 0, 'No address change was created');
      await ctx.page
        .getByText(/Change AC-\d+ submitted/)
        .first()
        .waitFor({ timeout: 3000 })
        .catch(() => {});
    },
  },
  {
    patterns: [
      'the advisor is told a Supervising Principal and then Tax Operations must approve it',
    ],
    run: async (ctx) => {
      const t = await ctx.page.locator('main').innerText();
      ctx.assert(
        /Supervising Principal and then Tax Operations must approve/.test(t),
        'No message saying a Supervising Principal and then Tax Operations must approve',
      );
    },
  },
  {
    patterns: ['the advisor is told the current address stays effective until both have approved'],
    run: async (ctx) => {
      const t = await ctx.page.locator('main').innerText();
      ctx.assert(
        /current address stays effective until both have approved/.test(t),
        'No message saying the current address stays effective until both approve',
      );
    },
  },
  {
    patterns: ['the new address becomes effective at once'],
    run: async (ctx) => {
      const v = await view(ctx);
      ctx.assert(
        JSON.stringify(v.client.effectiveAddress) === JSON.stringify(SAME),
        'The new address is not effective',
      );
      ctx.assert(v.addressChanges[0].status === 'EFFECTIVE', 'Change is not effective');
      const t = await ctx.page.getByTestId('effective-address').innerText();
      ctx.assert(t.includes(SAME.line1), 'Page does not show the new address');
    },
  },
  {
    patterns: ['no approval step from a Supervising Principal or Tax Operations is required'],
    run: async (ctx) => {
      const c = card(ctx);
      const labels = (await c.locator('.steps .step-label').allInnerTexts()).join('|');
      ctx.assert(!/approval/i.test(labels), 'Approval steps are shown: ' + labels);
      ctx.assert(
        (await c.getByRole('button', { name: 'Approve address change' }).count()) === 0,
        'Approve button shown',
      );
      const v = await view(ctx);
      ctx.assert(
        !v.addressChanges[0].history.some((e) => e.action === 'Approved'),
        'An approval was recorded',
      );
    },
  },
  {
    patterns: ['a Supervising Principal user views the Clients summary'],
    run: async (ctx) => {
      await setRole(ctx, 'SUPERVISING_PRINCIPAL');
      st(ctx).note = await summaryNote(ctx);
    },
  },
  {
    patterns: ['a Tax Operations user views the Clients summary'],
    run: async (ctx) => {
      await setRole(ctx, 'TAX_OPERATIONS');
      st(ctx).note = await summaryNote(ctx);
    },
  },
  {
    patterns: ["the note says 'Waiting for you'"],
    run: async (ctx) => {
      ctx.assert(/Waiting for you/i.test(st(ctx).note), 'Note says: ' + st(ctx).note);
    },
  },
  {
    patterns: ['the note names the Supervising Principal as the role holding the change'],
    run: async (ctx) => {
      ctx.assert(/Supervising Principal/.test(st(ctx).note), 'Note says: ' + st(ctx).note);
    },
  },
  {
    patterns: ['the note names Tax Operations as the role holding the change'],
    run: async (ctx) => {
      ctx.assert(/Tax Operations/.test(st(ctx).note), 'Note says: ' + st(ctx).note);
    },
  },
  {
    patterns: ['the application is open'],
    run: async (ctx) => {
      await ctx.page.goto(ctx.baseUrl + '/clients');
      await ctx.page.getByLabel('Acting as').waitFor();
    },
  },
  {
    patterns: ['the acting-as picker is viewed'],
    run: async (ctx) => {
      await ctx.page.getByLabel('Acting as').waitFor();
    },
  },
  {
    patterns: ['the picker offers Advisor, Supervising Principal, Operations and Tax Operations'],
    run: async (ctx) => {
      const opts = (await ctx.page.getByLabel('Acting as').locator('option').allInnerTexts()).map(
        (t) => t.trim(),
      );
      const want = ['Advisor', 'Supervising Principal', 'Operations', 'Tax Operations'];
      ctx.assert(
        want.length === opts.length && want.every((w) => opts.includes(w)),
        'Picker offers: ' + opts.join(', '),
      );
    },
  },
  {
    patterns: ['the acting role is Tax Operations'],
    run: async (ctx) => {
      await setRole(ctx, 'TAX_OPERATIONS');
    },
  },
  {
    patterns: ['the top bar is shown'],
    run: async (ctx) => {
      await ctx.page.goto(ctx.baseUrl + '/clients');
      await ctx.page.locator('header .user-chip').waitFor();
    },
  },
  {
    patterns: ["the Tax Operations demo user's name and initials are shown"],
    run: async (ctx) => {
      const chip = ctx.page.locator('header .user-chip');
      const t = await chip.innerText();
      ctx.assert(t.includes('Taylor Brooks'), 'Top bar does not show Taylor Brooks: ' + t);
      ctx.assert(
        /\bTB\b/.test(t.replace(/\s+/g, ' ')) ||
          (await chip.locator('.avatar').innerText()).trim() === 'TB',
        'Top bar does not show initials TB',
      );
    },
  },
];
