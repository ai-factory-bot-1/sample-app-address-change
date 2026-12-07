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
const CLIENT_ID = 'C-1001'; // Princeton, NJ
const OTHER_CLIENT_ID = 'C-1004'; // San Francisco, CA
const NEW_ADDRESS = { line1: '10 Main Street', city: 'Austin', state: 'TX', postalCode: '73301' };
const NJ_ADDRESS = { line1: '10 Main Street', city: 'Trenton', state: 'NJ', postalCode: '08608' };
const OTHER_ADDRESS = { line1: '20 Harbor Road', city: 'Austin', state: 'TX', postalCode: '73302' };
const STATE_DOCS = ['State tax residency certification', 'State withholding election form'];
const STAGE_PRINCIPAL = 'PENDING_PRINCIPAL_APPROVAL';
const STAGE_TAX = 'PENDING_TAX_OPERATIONS_APPROVAL';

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

async function getView(ctx, clientId = CLIENT_ID) {
  const r = await api(ctx, 'GET', `/api/clients/${clientId}`);
  ctx.assert(r.ok, `Could not load client ${clientId} through the API`);
  return r.json;
}

/** The newest address change of a client (the API lists the newest first). */
async function latestChange(ctx, clientId = CLIENT_ID) {
  const view = await getView(ctx, clientId);
  const change = view.addressChanges[0];
  ctx.assert(change, `Client ${clientId} has no address change`);
  return change;
}

async function openClientAs(ctx, role) {
  await ctx.page.goto(ctx.baseUrl + '/clients');
  await ctx.page.evaluate((r) => window.localStorage.setItem('advisor-workstation.role', r), role);
  await ctx.page.goto(ctx.baseUrl + `/clients/${CLIENT_ID}`);
  await ctx.page.getByRole('heading', { level: 1 }).waitFor();
  await ctx.page.getByLabel('Acting as').waitFor();
}

async function openListAs(ctx, role) {
  await ctx.page.goto(ctx.baseUrl + '/clients');
  await ctx.page.evaluate((r) => window.localStorage.setItem('advisor-workstation.role', r), role);
  await ctx.page.goto(ctx.baseUrl + '/clients');
  await ctx.page.locator('.summary').waitFor();
}

async function proposeAs(ctx, clientId, proposedAddress) {
  const r = await api(ctx, 'POST', `/api/clients/${clientId}/address-changes`, {
    actor: USERS.ADVISOR,
    proposedAddress,
  });
  ctx.assert(r.ok, `Could not propose an address change for ${clientId}: ${r.status}`);
  return r.json.addressChanges[0];
}

async function approveAs(ctx, changeId, actor) {
  return api(ctx, 'POST', `/api/address-changes/${changeId}/approve`, { actor });
}

/** Fills the Advisor's address form on the client page and submits it. */
async function submitAddress(ctx, address) {
  const form = ctx.page.getByRole('region', { name: 'Change mailing address' });
  await form.getByLabel('Street address').fill(address.line1);
  await form.getByLabel('City').fill(address.city);
  await form.getByLabel('State').selectOption(address.state);
  await form.getByLabel('ZIP code').fill(address.postalCode);
  await form.getByRole('button', { name: 'Submit address change' }).click();
  await ctx.page.locator('.notice').first().waitFor();
  st.changeId = (await latestChange(ctx)).id;
}

/** Tries to approve as each role through the API; returns the rejected attempts with their messages. */
async function rejectedAttempts(ctx, changeId, actors) {
  const out = [];
  for (const { label, actor } of actors) {
    const res = await approveAs(ctx, changeId, actor);
    ctx.assert(!res.ok, `API accepted approval by ${label} (status ${res.status})`);
    out.push({ label, message: res.json?.error?.message ?? '' });
  }
  return out;
}

const progressItem = (ctx, pattern) =>
  ctx.page
    .getByRole('list', { name: 'Progress' })
    .first()
    .locator('li')
    .filter({ hasText: pattern })
    .first();

export default [
  // ---- Given / When: setup and actions ----
  {
    patterns: [
      'an Advisor is preparing an address change for a client whose current address is in New Jersey',
    ],
    run: async (ctx) => {
      await openClientAs(ctx, 'ADVISOR');
      await ctx.page.getByRole('region', { name: 'Change mailing address' }).waitFor();
      const view = await getView(ctx);
      ctx.assert(
        view.client.effectiveAddress.state === 'NJ',
        'Client current address is not in New Jersey',
      );
    },
  },
  {
    patterns: ['the Advisor submits a mailing address in a different state'],
    run: async (ctx) => {
      await submitAddress(ctx, NEW_ADDRESS);
    },
  },
  {
    patterns: ['the Advisor submits a mailing address that is also in New Jersey'],
    run: async (ctx) => {
      await submitAddress(ctx, NJ_ADDRESS);
    },
  },
  {
    patterns: [
      'two clients have out-of-state address changes awaiting Supervising Principal approval',
    ],
    run: async (ctx) => {
      st.changeIds = [
        (await proposeAs(ctx, CLIENT_ID, NEW_ADDRESS)).id,
        (await proposeAs(ctx, OTHER_CLIENT_ID, OTHER_ADDRESS)).id,
      ];
    },
  },
  {
    patterns: ['a Supervising Principal opens the client list'],
    run: async (ctx) => openListAs(ctx, 'SUPERVISING_PRINCIPAL'),
  },
  {
    patterns: ['a user opens the client list'],
    run: async (ctx) => {
      await ctx.page.goto(ctx.baseUrl + '/clients');
      await ctx.page.locator('.summary').waitFor();
    },
  },
  {
    patterns: [
      'a client has an out-of-state address change awaiting Supervising Principal approval',
    ],
    run: async (ctx) => {
      await proposeAs(ctx, CLIENT_ID, NEW_ADDRESS);
    },
  },

  // ---- Then: the change record ----
  {
    patterns: ['the change is recorded as waiting for Supervising Principal approval'],
    run: async (ctx) => {
      const s = (await latestChange(ctx)).status;
      ctx.assert(s === STAGE_PRINCIPAL, `Expected awaiting Supervising Principal, got ${s}`);
    },
  },
  {
    patterns: [
      'the state tax residency certification and the state withholding election form are flagged',
    ],
    run: async (ctx) => {
      const flagged = (await latestChange(ctx)).flaggedDocuments ?? [];
      for (const doc of STATE_DOCS) {
        ctx.assert(flagged.includes(doc), `Not flagged: ${doc} (flagged: ${flagged.join(', ')})`);
      }
    },
  },
  {
    patterns: ['the flagged tax documents are listed'],
    run: async (ctx) => {
      const list = ctx.page.locator('.doc-list').first();
      await list.waitFor();
      const text = await list.innerText();
      for (const doc of STATE_DOCS) {
        ctx.assert(text.includes(doc), `Flagged document not listed: ${doc}`);
      }
    },
  },
  {
    patterns: ['the two approvals appear in the order they happened'],
    run: async (ctx) => {
      const change = await latestChange(ctx);
      const approvals = change.history.filter((e) => e.action === 'Approved');
      ctx.assert(approvals.length === 2, `Expected 2 approvals, found ${approvals.length}`);
      ctx.assert(
        approvals[0].role === 'SUPERVISING_PRINCIPAL' && approvals[1].role === 'TAX_OPERATIONS',
        `Approvals out of order: ${approvals.map((e) => e.role).join(', ')}`,
      );
      ctx.assert(
        Date.parse(approvals[0].at) <= Date.parse(approvals[1].at),
        'Second approval is earlier than the first',
      );
    },
  },
  {
    patterns: ['the earlier entries are unchanged'],
    run: async (ctx) => {
      const history = (await latestChange(ctx)).history;
      ctx.assert(
        history[0]?.action === 'Address change requested',
        'The request entry is not first',
      );
      const sp = history[1];
      ctx.assert(
        sp?.action === 'Approved' &&
          sp.role === 'SUPERVISING_PRINCIPAL' &&
          sp.actor === USERS.SUPERVISING_PRINCIPAL.name,
        'The Supervising Principal approval entry changed',
      );
    },
  },
  {
    patterns: ['the change takes effect immediately'],
    run: async (ctx) => {
      const s = (await latestChange(ctx)).status;
      ctx.assert(s === 'EFFECTIVE', `Expected EFFECTIVE immediately, got ${s}`);
    },
  },
  {
    patterns: ['the change needs no approval'],
    run: async (ctx) => {
      const change = await latestChange(ctx);
      ctx.assert(change.changesState === false, 'Change is marked as changing state');
      ctx.assert(
        !change.history.some((e) => e.action === 'Approved'),
        'Same-state change has an approval entry',
      );
    },
  },
  {
    patterns: ['no tax documents are flagged'],
    run: async (ctx) => {
      const flagged = (await latestChange(ctx)).flaggedDocuments ?? [];
      ctx.assert(flagged.length === 0, `Documents flagged: ${flagged.join(', ')}`);
    },
  },

  // ---- Then: approval errors (the attempts are repeated here; rejected attempts change nothing) ----
  {
    patterns: ['the error names the Supervising Principal as the role needed'],
    run: async (ctx) => {
      const id = st.changeId ?? (await latestChange(ctx)).id;
      const attempts = await rejectedAttempts(ctx, id, [
        { label: 'Advisor', actor: USERS.ADVISOR },
        { label: 'Operations', actor: USERS.OPERATIONS },
        { label: 'Tax Operations', actor: USERS.TAX_OPERATIONS },
      ]);
      for (const a of attempts) {
        ctx.assert(
          /Supervising Principal/.test(a.message),
          `Error for ${a.label} does not name the Supervising Principal: ${a.message}`,
        );
      }
    },
  },
  {
    patterns: ['the error names the Tax Operations role as the one needed'],
    run: async (ctx) => {
      const id = st.changeId ?? (await latestChange(ctx)).id;
      const attempts = await rejectedAttempts(ctx, id, [
        { label: 'Advisor', actor: USERS.ADVISOR },
        { label: 'Operations', actor: USERS.OPERATIONS },
        { label: 'Supervising Principal', actor: USERS.SUPERVISING_PRINCIPAL },
      ]);
      for (const a of attempts) {
        ctx.assert(
          /Tax Operations/.test(a.message),
          `Error for ${a.label} does not name Tax Operations: ${a.message}`,
        );
      }
    },
  },
  {
    patterns: [
      'the error says the second approval must come from a different person than the Supervising Principal',
    ],
    run: async (ctx) => {
      const id = st.changeId ?? (await latestChange(ctx)).id;
      const [attempt] = await rejectedAttempts(ctx, id, [
        {
          label: 'Supervising Principal acting as Tax Operations',
          actor: { name: USERS.SUPERVISING_PRINCIPAL.name, role: 'TAX_OPERATIONS' },
        },
      ]);
      ctx.assert(
        /different person/i.test(attempt.message) && /Supervising Principal/.test(attempt.message),
        `Error does not say the second approval must differ from the Supervising Principal: ${attempt.message}`,
      );
    },
  },

  // ---- Then: client page ----
  {
    patterns: ['the page names the Supervising Principal as the role being awaited'],
    run: async (ctx) => {
      for (const role of ['ADVISOR', 'OPERATIONS', 'TAX_OPERATIONS']) {
        await openClientAs(ctx, role);
        const card = ctx.page.getByRole('article').first();
        await card.waitFor();
        ctx.assert(
          /Supervising Principal/.test(await card.innerText()),
          `${LABELS[role]} page does not name the Supervising Principal as awaited`,
        );
      }
    },
  },
  {
    patterns: ['the page names Tax Operations as the role being awaited'],
    run: async (ctx) => {
      for (const role of ['ADVISOR', 'OPERATIONS', 'SUPERVISING_PRINCIPAL']) {
        await openClientAs(ctx, role);
        const card = ctx.page.getByRole('article').first();
        await card.waitFor();
        ctx.assert(
          /Tax Operations/.test(await card.innerText()),
          `${LABELS[role]} page does not name Tax Operations as awaited`,
        );
      }
    },
  },
  {
    patterns: ["the Supervising Principal stage is shown as done with the approver's name"],
    run: async (ctx) => {
      const li = progressItem(ctx, /Principal/);
      await li.waitFor();
      const cls = (await li.getAttribute('class')) ?? '';
      ctx.assert(
        cls.includes('is-done'),
        `Supervising Principal stage is not done: ${await li.innerText()}`,
      );
      ctx.assert(
        (await li.innerText()).includes(USERS.SUPERVISING_PRINCIPAL.name),
        'Supervising Principal stage does not show the approver name',
      );
    },
  },
  {
    patterns: ["both approval stages are shown as done with their approvers' names"],
    run: async (ctx) => {
      const sp = progressItem(ctx, /Principal/);
      const tax = progressItem(ctx, /Tax Operations/);
      for (const [li, name, label] of [
        [sp, USERS.SUPERVISING_PRINCIPAL.name, 'Supervising Principal'],
        [tax, USERS.TAX_OPERATIONS.name, 'Tax Operations'],
      ]) {
        await li.waitFor();
        const cls = (await li.getAttribute('class')) ?? '';
        ctx.assert(cls.includes('is-done'), `${label} stage is not done: ${await li.innerText()}`);
        ctx.assert((await li.innerText()).includes(name), `${label} stage lacks approver ${name}`);
      }
    },
  },
  {
    patterns: ['the page confirms that the new address is effective'],
    run: async (ctx) => {
      const text = await ctx.page.locator('.notice').first().innerText();
      ctx.assert(
        /effective/i.test(text),
        `Page does not confirm the new address is effective: ${text}`,
      );
      ctx.assert(!/still required/i.test(text), `Page still says approval is required: ${text}`);
    },
  },

  // ---- Then: client list ----
  {
    patterns: ["the client's entry shows no waiting change"],
    run: async (ctx) => {
      const r = await api(ctx, 'GET', '/api/clients');
      ctx.assert(r.ok, `Client list failed: ${r.status}`);
      const entry = r.json.clients.find((c) => c.id === CLIENT_ID);
      ctx.assert(entry, 'Client missing from list');
      ctx.assert(
        !entry.pendingChangeStatus,
        `Entry still shows a waiting change: ${entry.pendingChangeStatus}`,
      );
    },
  },
  {
    patterns: ['the summary counts two changes waiting for approval'],
    run: async (ctx) => {
      const stat = ctx.page.locator('.stat', { hasText: 'Address changes to approve' });
      await stat.waitFor();
      const value = (await stat.locator('.figure').innerText()).trim();
      ctx.assert(value === '2', `Summary counts ${value} changes waiting, expected 2`);
    },
  },
  {
    patterns: ['the summary states that the next approval is waiting for the acting user'],
    run: async (ctx) => {
      const stat = ctx.page.locator('.stat', { hasText: 'Address changes to approve' });
      await stat.waitFor();
      const text = await stat.innerText();
      ctx.assert(
        /waiting for you/i.test(text),
        `Summary does not say the next approval is waiting for you: ${text}`,
      );
    },
  },
  {
    patterns: ['the summary reflects the Supervising Principal as the next approver'],
    run: async (ctx) => {
      const stat = ctx.page.locator('.stat', { hasText: 'Address changes to approve' });
      await stat.waitFor();
      const text = await stat.innerText();
      ctx.assert(
        /Supervising Principal/i.test(text),
        `Summary does not name the Supervising Principal: ${text}`,
      );
    },
  },
  {
    patterns: ["the client's row shows that the change awaits Supervising Principal approval"],
    run: async (ctx) => {
      const row = ctx.page.locator('tbody tr', { hasText: CLIENT_ID });
      await row.waitFor();
      const text = await row.innerText();
      ctx.assert(
        /Supervising Principal|Awaiting approval/i.test(text) && !/Tax Operations/i.test(text),
        `Row does not show the change awaits Supervising Principal approval: ${text}`,
      );
    },
  },
  {
    patterns: ["the client's row shows that the change awaits Tax Operations approval"],
    run: async (ctx) => {
      const row = ctx.page.locator('tbody tr', { hasText: CLIENT_ID });
      await row.waitFor();
      const text = await row.innerText();
      ctx.assert(
        /Tax Operations/i.test(text),
        `Row does not show the change awaits Tax Operations approval: ${text}`,
      );
    },
  },
  {
    patterns: ['the row is marked as needing a person'],
    run: async (ctx) => {
      const row = ctx.page.locator('tbody tr', { hasText: CLIENT_ID });
      await row.waitFor();
      const cls = (await row.getAttribute('class')) ?? '';
      ctx.assert(
        cls.includes('needs-person'),
        `Row is not marked as needing a person: class="${cls}"`,
      );
    },
  },
];
