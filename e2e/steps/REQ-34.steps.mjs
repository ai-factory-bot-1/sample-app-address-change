/* eslint-disable -- generated code */
const ADVISOR = { name: 'Alex Morgan', role: 'ADVISOR' };
const PRINCIPAL = { name: 'Priya Shah', role: 'SUPERVISING_PRINCIPAL' };
const TAX = { name: 'Taylor Green', role: 'TAX_OPERATIONS' };
const CLIENT_ID = 'C-1001';
const OUT_OF_STATE = {
  line1: '350 West 42nd Street',
  city: 'New York',
  state: 'NY',
  postalCode: '10036',
};
const SAME_STATE = {
  line1: '10 Park Place',
  city: 'Newark',
  state: 'NJ',
  postalCode: '07102',
};

function formatAddress(a) {
  return `${a.line1}, ${a.city}, ${a.state} ${a.postalCode}`;
}

function sameAddr(a, b) {
  return (
    a.line1 === b.line1 && a.city === b.city && a.state === b.state && a.postalCode === b.postalCode
  );
}

function isPendingStatus(status) {
  return status === 'PENDING_PRINCIPAL_APPROVAL' || status === 'PENDING_TAX_APPROVAL';
}

async function vClient(ctx) {
  const r = await apiGet(ctx, '/api/clients/' + CLIENT_ID);
  ctx.assert(r.ok, 'Could not load client ' + CLIENT_ID + ' (status ' + r.status + ').');
  return r.body;
}

function vPending(view) {
  return (view.addressChanges || []).find((c) => isPendingStatus(c.status));
}

function vLatest(view) {
  return (view.addressChanges || [])[0];
}

function vError(r) {
  return (r.body && r.body.error && r.body.error.message) || JSON.stringify(r.body);
}

async function vEnsureFirst(ctx) {
  const view = await vClient(ctx);
  const found = (view.addressChanges || []).find(function (c) {
    return c.status === 'PENDING_PRINCIPAL_APPROVAL';
  });
  if (found) return found;
  const other = vPending(view);
  ctx.assert(!other, 'Another change is already waiting for approval.');
  const r = await apiPost(ctx, '/api/clients/' + CLIENT_ID + '/address-changes', {
    actor: ADVISOR,
    proposedAddress: OUT_OF_STATE,
  });
  ctx.assert(
    r.status === 201,
    'Could not propose an out-of-state address change: ' + JSON.stringify(r.body),
  );
  return r.body.addressChanges[0];
}

async function vEnsureTax(ctx) {
  const view = await vClient(ctx);
  const second = (view.addressChanges || []).find(function (c) {
    return c.status === 'PENDING_TAX_APPROVAL';
  });
  if (second) return second;
  const first = await vEnsureFirst(ctx);
  if (first.status !== 'PENDING_PRINCIPAL_APPROVAL') return first;
  const r = await apiPost(ctx, '/api/address-changes/' + first.id + '/approve', {
    actor: PRINCIPAL,
  });
  ctx.assert(
    r.ok,
    'Could not record the Supervising Principal approval: ' + JSON.stringify(r.body),
  );
  return (r.body.addressChanges || []).find((c) => c.id === first.id);
}

function vCard(ctx, change) {
  return ctx.page.getByRole('article', { name: 'Address change ' + change.id });
}

async function vGotoClient(ctx) {
  await ctx.page.goto(ctx.baseUrl + '/clients/' + CLIENT_ID);
  await ctx.page.locator('[data-testid="effective-address"]').waitFor({ timeout: 10000 });
}

async function vViewAs(ctx, role) {
  const view = await vClient(ctx);
  const change = vPending(view) || vLatest(view);
  ctx.assert(change, 'No address change to view yet.');
  await ctx.page.goto(ctx.baseUrl + '/clients/' + CLIENT_ID);
  await ctx.page.locator('#acting-as').selectOption(role);
  await vCard(ctx, change).waitFor({ timeout: 10000 });
  return change;
}

async function vApproveUI(ctx, role, needStatus) {
  const change =
    needStatus === 'PENDING_PRINCIPAL_APPROVAL' ? await vEnsureFirst(ctx) : await vEnsureTax(ctx);
  ctx.assert(
    change.status === needStatus,
    'Expected a change with status ' + needStatus + ' but saw ' + change.status + '.',
  );
  await ctx.page.goto(ctx.baseUrl + '/clients/' + CLIENT_ID);
  await ctx.page.locator('#acting-as').selectOption(role);
  const card = vCard(ctx, change);
  await card.waitFor({ timeout: 10000 });
  await card.getByRole('button', { name: 'Approve address change' }).click();
  await ctx.page.locator('.notice', { hasText: /Approved/i }).waitFor({ timeout: 10000 });
  return change;
}

async function apiPost(ctx, path, data) {
  const res = await ctx.page.request.post(ctx.baseUrl + path, { data });
  let body = null;
  try {
    body = await res.json();
  } catch {
    body = null;
  }
  return { status: res.status(), ok: res.ok(), body };
}

async function apiGet(ctx, path) {
  const res = await ctx.page.request.get(ctx.baseUrl + path);
  let body = null;
  try {
    body = await res.json();
  } catch {
    body = null;
  }
  return { status: res.status(), ok: res.ok(), body };
}

async function loadClient(ctx, clientId) {
  const r = await apiGet(ctx, `/api/clients/${clientId}`);
  ctx.assert(r.ok, `Could not load client ${clientId} (status ${r.status}).`);
  return r.body;
}

function findChange(view, id) {
  return (view.addressChanges || []).find((c) => c.id === id);
}

async function setupPendingFirst(ctx) {
  const view = await loadClient(ctx, CLIENT_ID);
  ctx.clientId = CLIENT_ID;
  ctx.clientName = view.client.name;
  ctx.before = view.client.effectiveAddress;
  ctx.proposed = { ...OUT_OF_STATE };
  const r = await apiPost(ctx, `/api/clients/${CLIENT_ID}/address-changes`, {
    actor: ADVISOR,
    proposedAddress: OUT_OF_STATE,
  });
  ctx.assert(
    r.status === 201,
    `Could not propose an out-of-state address change (status ${r.status}): ${JSON.stringify(r.body)}`,
  );
  ctx.changeId = r.body.addressChanges[0].id;
}

async function setupTaxPending(ctx) {
  await setupPendingFirst(ctx);
  const r = await apiPost(ctx, `/api/address-changes/${ctx.changeId}/approve`, {
    actor: PRINCIPAL,
  });
  ctx.assert(
    r.ok,
    `Could not record the Supervising Principal approval (status ${r.status}): ${JSON.stringify(r.body)}`,
  );
}

async function setupEffective(ctx) {
  await setupTaxPending(ctx);
  const r = await apiPost(ctx, `/api/address-changes/${ctx.changeId}/approve`, { actor: TAX });
  ctx.assert(
    r.ok,
    `Could not record the Tax Operations approval (status ${r.status}): ${JSON.stringify(r.body)}`,
  );
}

async function gotoClient(ctx) {
  ctx.assert(ctx.clientId, 'No client selected yet.');
  await ctx.page.goto(`${ctx.baseUrl}/clients/${ctx.clientId}`);
  await ctx.page.locator('[data-testid="effective-address"]').waitFor({ timeout: 10000 });
}

function changeCard(ctx) {
  ctx.assert(ctx.changeId, 'No address change selected yet.');
  return ctx.page.getByRole('article', { name: `Address change ${ctx.changeId}` });
}

async function viewChangeAs(ctx, role) {
  await gotoClient(ctx);
  await ctx.page.locator('#acting-as').selectOption(role);
  await changeCard(ctx).waitFor({ timeout: 10000 });
}

async function tryApprove(ctx, actor) {
  ctx.assert(ctx.changeId, 'No address change selected yet.');
  ctx.lastApprove = await apiPost(ctx, `/api/address-changes/${ctx.changeId}/approve`, {
    actor,
  });
}

async function approveViaUI(ctx, role) {
  ctx.assert(ctx.changeId, 'No address change selected yet.');
  ctx.assert(ctx.clientId, 'No client selected yet.');
  await ctx.page.goto(`${ctx.baseUrl}/clients/${ctx.clientId}`);
  await ctx.page.locator('#acting-as').selectOption(role);
  const card = changeCard(ctx);
  await card.waitFor({ timeout: 10000 });
  await card.getByRole('button', { name: 'Approve address change' }).click();
  await ctx.page.locator('.notice', { hasText: /Approved/i }).waitFor({ timeout: 10000 });
}

export default [
  {
    patterns: ['the app is open on any page'],
    run: async (ctx) => {
      await ctx.page.goto(`${ctx.baseUrl}/clients`);
      await ctx.page.locator('.topbar').waitFor({ timeout: 10000 });
    },
  },
  {
    patterns: ['a user looks at the Acting as picker in the top bar'],
    run: async (ctx) => {
      await ctx.page.goto(`${ctx.baseUrl}/clients`);
      await ctx.page.locator('#acting-as').waitFor({ timeout: 10000 });
      await ctx.page.locator('.role-picker').scrollIntoViewIfNeeded();
    },
  },
  {
    patterns: ['the options are Advisor, Supervising Principal, Operations and Tax Operations'],
    run: async (ctx) => {
      const options = await ctx.page.locator('#acting-as option').allTextContents();
      const got = options.map((t) => t.trim());
      ctx.assert(
        got.length === 4 &&
          got[0] === 'Advisor' &&
          got[1] === 'Supervising Principal' &&
          got[2] === 'Operations' &&
          got[3] === 'Tax Operations',
        `Expected the Acting as options to be Advisor, Supervising Principal, Operations and Tax Operations, saw: ${got.join(', ')}.`,
      );
    },
  },
  {
    patterns: ['a user selects Tax Operations in the Acting as picker'],
    run: async (ctx) => {
      await ctx.page.goto(`${ctx.baseUrl}/clients`);
      await ctx.page.locator('#acting-as').selectOption('TAX_OPERATIONS');
      const value = await ctx.page.locator('#acting-as').inputValue();
      ctx.assert(value === 'TAX_OPERATIONS', 'Could not select Tax Operations in the picker.');
    },
  },
  {
    patterns: ['the top bar is shown'],
    run: async (ctx) => {
      await ctx.page.locator('.topbar').waitFor({ timeout: 10000 });
      ctx.assert(await ctx.page.locator('.topbar').isVisible(), 'The top bar is not shown.');
    },
  },
  {
    patterns: ["the acting Tax Operations user's name and initials are shown"],
    run: async (ctx) => {
      const chip = ctx.page.locator('.topbar .user-chip');
      await chip.waitFor({ timeout: 10000 });
      const text = (await chip.textContent()) ?? '';
      ctx.assert(
        text.includes('Taylor Green'),
        `Expected the top bar to show the Tax Operations user's name, saw: ${text.trim()}.`,
      );
      ctx.assert(
        text.includes('TG'),
        `Expected the top bar to show the Tax Operations user's initials, saw: ${text.trim()}.`,
      );
    },
  },
  {
    patterns: ['an out-of-state address change has the Supervising Principal approval'],
    run: async (ctx) => {
      await setupTaxPending(ctx);
    },
  },
  {
    patterns: ['an out-of-state address change is waiting for Tax Operations approval'],
    aliasOf: 'an out-of-state address change has the Supervising Principal approval',
  },
  {
    patterns: [
      'an out-of-state address change has the Supervising Principal approval and is waiting for its second approval',
    ],
    aliasOf: 'an out-of-state address change has the Supervising Principal approval',
  },
  {
    patterns: ['a Tax Operations user with a valid actor submits an approval request'],
    run: async (ctx) => {
      const change = await vEnsureTax(ctx);
      const r = await apiPost(ctx, '/api/address-changes/' + change.id + '/approve', {
        actor: TAX,
      });
      ctx.assert(r.ok, 'The approval request was rejected: ' + vError(r) + '.');
    },
  },
  {
    patterns: ['the request is not rejected as an invalid actor'],
    run: async (ctx) => {
      const view = await vClient(ctx);
      const change = vLatest(view);
      ctx.assert(change, 'No address change exists.');
      ctx.assert(
        change.status === 'EFFECTIVE',
        'The Tax Operations approval was not accepted for ' +
          change.id +
          ' (status ' +
          change.status +
          ').',
      );
    },
  },
  {
    patterns: ['an out-of-state address change is waiting for its first approval'],
    run: async (ctx) => {
      await setupPendingFirst(ctx);
    },
  },
  {
    patterns: ['an out-of-state address change is pending'],
    aliasOf: 'an out-of-state address change is waiting for its first approval',
  },
  {
    patterns: ['an Advisor tries to approve the change'],
    run: async (ctx) => {
      const firstChange = await vEnsureFirst(ctx);
      await apiPost(ctx, '/api/address-changes/' + firstChange.id + '/approve', {
        actor: ADVISOR,
      });
    },
  },
  {
    patterns: ['the approval is refused and names the Supervising Principal as the required role'],
    run: async (ctx) => {
      const firstChange = await vEnsureFirst(ctx);
      const r = await apiPost(ctx, '/api/address-changes/' + firstChange.id + '/approve', {
        actor: ADVISOR,
      });
      ctx.assert(r.ok === false, 'Expected the Advisor approval to be refused.');
      ctx.assert(
        /Supervising Principal/.test(vError(r)),
        'Expected the refusal to name the Supervising Principal: ' + vError(r) + '.',
      );
    },
  },
  {
    patterns: ['a Supervising Principal tries to approve the change again'],
    run: async (ctx) => {
      const taxChange = await vEnsureTax(ctx);
      await apiPost(ctx, '/api/address-changes/' + taxChange.id + '/approve', {
        actor: PRINCIPAL,
      });
    },
  },
  {
    patterns: ['the approval is refused and names Tax Operations as the required role'],
    run: async (ctx) => {
      const taxChange = await vEnsureTax(ctx);
      const r = await apiPost(ctx, '/api/address-changes/' + taxChange.id + '/approve', {
        actor: PRINCIPAL,
      });
      ctx.assert(r.ok === false, 'Expected the repeat approval to be refused.');
      ctx.assert(
        /Tax Operations/.test(vError(r)),
        'Expected the refusal to name Tax Operations: ' + vError(r) + '.',
      );
    },
  },
  {
    patterns: ['a client has a current mailing address'],
    run: async (ctx) => {
      const view = await loadClient(ctx, CLIENT_ID);
      ctx.clientId = CLIENT_ID;
      ctx.clientName = view.client.name;
      ctx.before = view.client.effectiveAddress;
      ctx.assert(
        view.client.effectiveAddress && view.client.effectiveAddress.line1,
        'The client has no current mailing address.',
      );
    },
  },
  {
    patterns: ['an Advisor submits a valid address in a different state'],
    run: async (ctx) => {
      if (!ctx.clientId) {
        const view = await loadClient(ctx, CLIENT_ID);
        ctx.clientId = CLIENT_ID;
        ctx.clientName = view.client.name;
        ctx.before = view.client.effectiveAddress;
      }
      ctx.proposed = { ...OUT_OF_STATE };
      const r = await apiPost(ctx, `/api/clients/${ctx.clientId}/address-changes`, {
        actor: ADVISOR,
        proposedAddress: OUT_OF_STATE,
      });
      ctx.assert(
        r.status === 201,
        `Could not submit an out-of-state address (status ${r.status}): ${JSON.stringify(r.body)}.`,
      );
      ctx.changeId = r.body.addressChanges[0].id;
    },
  },
  {
    patterns: ['the change is pending'],
    run: async (ctx) => {
      const view = await vClient(ctx);
      const change = vPending(view) || vLatest(view);
      ctx.assert(change, 'No address change was created.');
      ctx.assert(
        /^PENDING/.test(change.status),
        'Expected the change to be pending, saw status ' + change.status + '.',
      );
    },
  },
  {
    patterns: ["the client's effective address is unchanged"],
    run: async (ctx) => {
      const view = await vClient(ctx);
      const change = vPending(view) || vLatest(view);
      ctx.assert(change, 'No address change was created.');
      ctx.assert(
        sameAddr(view.client.effectiveAddress, change.previousAddress),
        'Expected the effective address to stay ' + formatAddress(change.previousAddress) + '.',
      );
    },
  },
  {
    patterns: ['a Supervising Principal approves the change'],
    run: async (ctx) => {
      await vApproveUI(ctx, 'SUPERVISING_PRINCIPAL', 'PENDING_PRINCIPAL_APPROVAL');
    },
  },
  {
    patterns: ['the change remains pending for Tax Operations approval'],
    run: async (ctx) => {
      const view = await vClient(ctx);
      const change = vPending(view) || vLatest(view);
      ctx.assert(change, 'No address change was created.');
      ctx.assert(
        change.status === 'PENDING_TAX_APPROVAL',
        'Expected the change to stay pending for Tax Operations, saw ' + change.status + '.',
      );
    },
  },
  {
    patterns: ['the new address is not effective'],
    run: async (ctx) => {
      const view = await vClient(ctx);
      const change = vPending(view) || vLatest(view);
      ctx.assert(change, 'No address change was created.');
      ctx.assert(
        sameAddr(view.client.effectiveAddress, change.previousAddress),
        'Expected the new address not to be effective yet.',
      );
    },
  },
  {
    patterns: ['a Tax Operations user approves the change'],
    run: async (ctx) => {
      await vApproveUI(ctx, 'TAX_OPERATIONS', 'PENDING_TAX_APPROVAL');
    },
  },
  {
    patterns: ["the proposed address becomes the client's effective address"],
    run: async (ctx) => {
      const view = await vClient(ctx);
      const change = vLatest(view);
      ctx.assert(change, 'No address change was created.');
      ctx.assert(
        sameAddr(view.client.effectiveAddress, change.proposedAddress),
        'Expected ' + formatAddress(change.proposedAddress) + ' to be effective.',
      );
    },
  },
  {
    patterns: ['a Tax Operations user tries to approve the change'],
    run: async (ctx) => {
      const seen = await vClient(ctx);
      const seenChange = vPending(seen) || vLatest(seen);
      ctx.assert(seenChange, 'No address change to approve yet.');
      await apiPost(ctx, '/api/address-changes/' + seenChange.id + '/approve', { actor: TAX });
    },
  },
  {
    patterns: ['a Tax Operations user tries to approve the change again'],
    aliasOf: 'a Tax Operations user tries to approve the change',
  },
  {
    patterns: ['the approval is refused'],
    run: async (ctx) => {
      const seen = await vClient(ctx);
      const seenChange = vPending(seen) || vLatest(seen);
      ctx.assert(seenChange, 'No address change to approve yet.');
      const r = await apiPost(ctx, '/api/address-changes/' + seenChange.id + '/approve', {
        actor: TAX,
      });
      ctx.assert(r.ok === false, 'Expected the Tax Operations approval to be refused.');
    },
  },
  {
    patterns: ['a person has given the Supervising Principal approval for an out-of-state change'],
    run: async (ctx) => {
      await setupTaxPending(ctx);
      ctx.firstApprover = PRINCIPAL.name;
    },
  },
  {
    patterns: ['the same person tries to give the second approval'],
    run: async (ctx) => {
      const taxChange = await vEnsureTax(ctx);
      const firstApproval = (taxChange.history || []).find(function (e) {
        return e.action === 'Approved';
      });
      const sameName = (firstApproval && firstApproval.actor) || PRINCIPAL.name;
      await apiPost(ctx, '/api/address-changes/' + taxChange.id + '/approve', {
        actor: { name: sameName, role: 'TAX_OPERATIONS' },
      });
    },
  },
  {
    patterns: ['the second approval is refused'],
    run: async (ctx) => {
      const taxChange = await vEnsureTax(ctx);
      const firstApproval = (taxChange.history || []).find(function (e) {
        return e.action === 'Approved';
      });
      const sameName = (firstApproval && firstApproval.actor) || PRINCIPAL.name;
      const r = await apiPost(ctx, '/api/address-changes/' + taxChange.id + '/approve', {
        actor: { name: sameName, role: 'TAX_OPERATIONS' },
      });
      ctx.assert(r.ok === false, 'Expected the second approval to be refused.');
    },
  },
  {
    patterns: ['an out-of-state address change has both approvals'],
    run: async (ctx) => {
      await setupEffective(ctx);
    },
  },
  {
    patterns: ['an out-of-state address change has both approvals and is effective'],
    aliasOf: 'an out-of-state address change has both approvals',
  },
  {
    patterns: ['the change history is shown'],
    run: async (ctx) => {
      const historyView = await vClient(ctx);
      const historyChange = vPending(historyView) || vLatest(historyView);
      ctx.assert(historyChange, 'No address change to show yet.');
      await vGotoClient(ctx);
      const card = vCard(ctx, historyChange);
      await card.waitFor({ timeout: 10000 });
      await card.locator('.history').waitFor({ timeout: 10000 });
    },
  },
  {
    patterns: ["both approvals appear with the approver's name, role and time"],
    run: async (ctx) => {
      const historyView = await vClient(ctx);
      const historyChange =
        (historyView.addressChanges || []).find(function (c) {
          return c.status === 'EFFECTIVE' && c.changesState;
        }) || vLatest(historyView);
      ctx.assert(historyChange, 'No address change to show yet.');
      const card = vCard(ctx, historyChange);
      await card.waitFor({ timeout: 10000 });
      const text = (await card.locator('.history').textContent()) ?? '';
      ctx.assert(
        text.includes('Priya Shah') && text.includes('Taylor Green'),
        `Expected both approvers' names in the history, saw: ${text.trim()}.`,
      );
      ctx.assert(
        text.includes('Supervising Principal') && text.includes('Tax Operations'),
        `Expected both approver roles in the history, saw: ${text.trim()}.`,
      );
      ctx.assert(
        /20\d{2}/.test(text),
        `Expected the approval times in the history, saw: ${text.trim()}.`,
      );
    },
  },
  {
    patterns: ['a Tax Operations user views the change'],
    run: async (ctx) => {
      await vViewAs(ctx, 'TAX_OPERATIONS');
    },
  },
  {
    patterns: ['no approval action is shown'],
    run: async (ctx) => {
      const seen = await vClient(ctx);
      const seenChange = vPending(seen) || vLatest(seen);
      ctx.assert(seenChange, 'No address change to show yet.');
      const card = vCard(ctx, seenChange);
      await card.waitFor({ timeout: 10000 });
      const count = await card.getByRole('button', { name: 'Approve address change' }).count();
      ctx.assert(count === 0, 'Expected no approval action to be shown.');
    },
  },
  {
    patterns: ['a locked note names the Supervising Principal as the required role'],
    run: async (ctx) => {
      const seen = await vClient(ctx);
      const seenChange = vPending(seen) || vLatest(seen);
      ctx.assert(seenChange, 'No address change to show yet.');
      const card = vCard(ctx, seenChange);
      await card.waitFor({ timeout: 10000 });
      const text = (await card.locator('.locked').textContent()) ?? '';
      ctx.assert(
        /Supervising Principal/.test(text),
        `Expected a locked note naming the Supervising Principal, saw: ${text.trim()}.`,
      );
    },
  },
  {
    patterns: ['an Advisor views the change'],
    run: async (ctx) => {
      await vViewAs(ctx, 'ADVISOR');
    },
  },
  {
    patterns: ['a locked note names Tax Operations as the required role'],
    run: async (ctx) => {
      const seen = await vClient(ctx);
      const seenChange = vPending(seen) || vLatest(seen);
      ctx.assert(seenChange, 'No address change to show yet.');
      const card = vCard(ctx, seenChange);
      await card.waitFor({ timeout: 10000 });
      const text = (await card.locator('.locked').textContent()) ?? '';
      ctx.assert(
        /Tax Operations/.test(text),
        `Expected a locked note naming Tax Operations, saw: ${text.trim()}.`,
      );
    },
  },
  {
    patterns: ['a Supervising Principal views the change'],
    run: async (ctx) => {
      await vViewAs(ctx, 'SUPERVISING_PRINCIPAL');
    },
  },
  {
    patterns: ['the approval action is shown to the Supervising Principal'],
    run: async (ctx) => {
      const seen = await vClient(ctx);
      const seenChange = vPending(seen) || vLatest(seen);
      ctx.assert(seenChange, 'No address change to show yet.');
      const card = vCard(ctx, seenChange);
      await card.waitFor({ timeout: 10000 });
      const button = card.getByRole('button', { name: 'Approve address change' });
      await button.waitFor({ timeout: 10000 });
      ctx.assert(await button.isVisible(), 'Expected the approval action to be shown.');
    },
  },
  {
    patterns: ['the approval action is shown to the Tax Operations user'],
    aliasOf: 'the approval action is shown to the Supervising Principal',
  },
  {
    patterns: [
      'the change has the Supervising Principal approval and a Tax Operations user views it',
    ],
    run: async (ctx) => {
      await vEnsureTax(ctx);
      await vViewAs(ctx, 'TAX_OPERATIONS');
    },
  },
  {
    patterns: ['the change card is shown'],
    run: async (ctx) => {
      const seen = await vClient(ctx);
      const seenChange = vPending(seen) || vLatest(seen);
      ctx.assert(seenChange, 'No address change to show yet.');
      await vGotoClient(ctx);
      await vCard(ctx, seenChange).waitFor({ timeout: 10000 });
    },
  },
  {
    patterns: [
      'the steps show the Supervising Principal approval followed by the Tax Operations approval',
    ],
    run: async (ctx) => {
      const stepsView = await vClient(ctx);
      const stepsChange = vPending(stepsView) || vLatest(stepsView);
      ctx.assert(stepsChange, 'No address change to show yet.');
      const card = vCard(ctx, stepsChange);
      await card.waitFor({ timeout: 10000 });
      const text = (await card.locator('.steps').textContent()) ?? '';
      const first = text.indexOf('Supervising Principal approval');
      const second = text.indexOf('Tax Operations approval');
      ctx.assert(
        first >= 0 && second >= 0 && first < second,
        `Expected the steps to show Supervising Principal approval before Tax Operations approval, saw: ${text.trim()}.`,
      );
    },
  },
  {
    patterns: ['an Advisor is completing the address change form for a client'],
    run: async (ctx) => {
      const view = await loadClient(ctx, CLIENT_ID);
      ctx.clientId = CLIENT_ID;
      ctx.clientName = view.client.name;
      ctx.before = view.client.effectiveAddress;
      await ctx.page.goto(`${ctx.baseUrl}/clients/${CLIENT_ID}`);
      await ctx.page.locator('#acting-as').selectOption('ADVISOR');
      await ctx.page
        .getByRole('button', { name: 'Submit address change' })
        .waitFor({ timeout: 10000 });
    },
  },
  {
    patterns: ['the Advisor enters an address in a different state'],
    run: async (ctx) => {
      await ctx.page.getByLabel('Street address').fill(OUT_OF_STATE.line1);
      await ctx.page.getByLabel('City').fill(OUT_OF_STATE.city);
      await ctx.page.getByLabel('State').selectOption(OUT_OF_STATE.state);
      await ctx.page.getByLabel('ZIP code').fill(OUT_OF_STATE.postalCode);
    },
  },
  {
    patterns: [
      'the form says the change waits for Supervising Principal approval and then Tax Operations approval',
    ],
    run: async (ctx) => {
      const hint = ctx.page.locator('.route-hint', { hasText: /Supervising Principal/ });
      await hint.waitFor({ timeout: 10000 });
      const text = (await hint.textContent()) ?? '';
      ctx.assert(
        /Supervising Principal/.test(text) && /Tax Operations/.test(text),
        `Expected the form to mention both approvals, saw: ${text.trim()}.`,
      );
    },
  },
  {
    patterns: ['the confirmation says the change is pending Tax Operations approval'],
    run: async (ctx) => {
      const notice = ctx.page.locator('.notice');
      await notice.first().waitFor({ timeout: 10000 });
      const text = (await notice.first().textContent()) ?? '';
      ctx.assert(
        /pending/i.test(text) && /Tax Operations/.test(text),
        `Expected a confirmation pending Tax Operations approval, saw: ${text.trim()}.`,
      );
    },
  },
  {
    patterns: ['the confirmation says the new address is effective'],
    run: async (ctx) => {
      const notice = ctx.page.locator('.notice');
      await notice.first().waitFor({ timeout: 10000 });
      const text = (await notice.first().textContent()) ?? '';
      ctx.assert(
        /effective/i.test(text),
        `Expected a confirmation that the new address is effective, saw: ${text.trim()}.`,
      );
    },
  },
  {
    patterns: ['the client list is loaded'],
    run: async (ctx) => {
      await ctx.page.goto(`${ctx.baseUrl}/clients`);
      await ctx.page.getByRole('heading', { name: 'Clients' }).waitFor({ timeout: 10000 });
      await ctx.page.locator('.summary').waitFor({ timeout: 10000 });
    },
  },
  {
    patterns: ['a user opens the client list'],
    aliasOf: 'the client list is loaded',
  },
  {
    patterns: ['the client still has a pending status'],
    run: async (ctx) => {
      const row = ctx.page.locator('tbody tr', { hasText: ctx.clientName || 'Jordan Lee' });
      await row.first().waitFor({ timeout: 10000 });
      const text = (await row.first().textContent()) ?? '';
      ctx.assert(
        /Awaiting approval/.test(text),
        `Expected the client to still show a pending status, saw: ${text.trim()}.`,
      );
    },
  },
  {
    patterns: ['the client appears in search results'],
    run: async (ctx) => {
      const name = ctx.clientName || 'Jordan Lee';
      await ctx.page.goto(`${ctx.baseUrl}/clients`);
      await ctx.page.locator('.search-trigger').click();
      await ctx.page.getByLabel('Search clients and applications').fill(name);
      await ctx.page
        .locator('.palette-item', { hasText: name })
        .first()
        .waitFor({ timeout: 10000 });
    },
  },
  {
    patterns: ['the client is marked as waiting for someone'],
    run: async (ctx) => {
      const name = ctx.clientName || 'Jordan Lee';
      const item = ctx.page.locator('.palette-item', { hasText: name }).first();
      await item.waitFor({ timeout: 10000 });
      const dots = await item.locator('.dot').count();
      ctx.assert(dots > 0, `Expected ${name} to be marked as waiting for someone.`);
    },
  },
  {
    patterns: ['the change is counted as still to approve'],
    run: async (ctx) => {
      const stat = ctx.page.locator('.summary .stat', {
        hasText: 'Address changes to approve',
      });
      await stat.waitFor({ timeout: 10000 });
      const figure = ((await stat.locator('.figure').textContent()) ?? '').trim();
      ctx.assert(
        Number.parseInt(figure, 10) >= 1,
        `Expected the change to still be counted to approve, saw: ${figure}.`,
      );
    },
  },
  {
    patterns: ['the summary shows Tax Operations as the current approver'],
    run: async (ctx) => {
      const stat = ctx.page.locator('.summary .stat', {
        hasText: 'Address changes to approve',
      });
      await stat.waitFor({ timeout: 10000 });
      const note = (await stat.locator('.stat-note').textContent()) ?? '';
      ctx.assert(
        /Tax Operations/.test(note),
        `Expected the summary to show Tax Operations as the current approver, saw: ${note.trim()}.`,
      );
    },
  },
  {
    patterns: ['the client page is shown'],
    run: async (ctx) => {
      await vGotoClient(ctx);
    },
  },
  {
    patterns: ['the waiting note is still shown'],
    run: async (ctx) => {
      const note = ctx.page.locator('.pending-note');
      await note.waitFor({ timeout: 10000 });
      const text = (await note.textContent()) ?? '';
      ctx.assert(
        /waiting for approval/i.test(text),
        `Expected the waiting note to still be shown, saw: ${text.trim()}.`,
      );
    },
  },
  {
    patterns: ['the current address is still shown as effective'],
    run: async (ctx) => {
      const view = await vClient(ctx);
      const change = vPending(view) || vLatest(view);
      ctx.assert(change, 'No address change to compare yet.');
      const el = ctx.page.locator('[data-testid="effective-address"]');
      await el.waitFor({ timeout: 10000 });
      const text = ((await el.textContent()) ?? '').trim();
      ctx.assert(
        text === formatAddress(change.previousAddress),
        'Expected the previous address to still be shown as effective, saw: ' + text + '.',
      );
    },
  },
  {
    patterns: ['an Advisor submits a valid address in the same state'],
    run: async (ctx) => {
      if (!ctx.clientId) {
        const view = await loadClient(ctx, CLIENT_ID);
        ctx.clientId = CLIENT_ID;
        ctx.clientName = view.client.name;
        ctx.before = view.client.effectiveAddress;
      }
      ctx.proposed = { ...SAME_STATE };
      const r = await apiPost(ctx, `/api/clients/${ctx.clientId}/address-changes`, {
        actor: ADVISOR,
        proposedAddress: SAME_STATE,
      });
      ctx.assert(
        r.status === 201,
        `Could not submit a same-state address (status ${r.status}): ${JSON.stringify(r.body)}.`,
      );
      ctx.changeId = r.body.addressChanges[0].id;
    },
  },
  {
    patterns: ['the new address is effective immediately with no approval'],
    run: async (ctx) => {
      const view = await vClient(ctx);
      ctx.assert(
        sameAddr(view.client.effectiveAddress, SAME_STATE),
        'Expected the same-state address to be effective immediately.',
      );
      const change = vLatest(view);
      ctx.assert(
        change && change.status === 'EFFECTIVE' && change.changesState === false,
        'Expected the same-state change to be effective with no approval.',
      );
    },
  },
];
