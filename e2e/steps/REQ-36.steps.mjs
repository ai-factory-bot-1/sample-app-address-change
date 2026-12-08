/* eslint-disable -- generated code */
// REQ-36: Tax Operations must also approve out-of-state address changes.
// Helpers use the app's HTTP API for setup/attempts that the UI cannot express
// (e.g. a wrong-role or same-person approval, where the button is hidden),
// and the real screens for submissions, approvals and confirmations.

const CLIENT_ID = 'C-1001'; // Jordan Lee, NJ in the seed
const ORIGINAL = { line1: '41 Nassau Street', city: 'Princeton', state: 'NJ', postalCode: '08542' };
const SAME_STATE_NEW = {
  line1: '118 Nassau Street',
  city: 'Princeton',
  state: 'NJ',
  postalCode: '08542',
};
const OUT_OF_STATE_NEW = {
  line1: '350 West 42nd Street',
  city: 'New York',
  state: 'NY',
  postalCode: '10036',
};
const ANOTHER_OUT_OF_STATE = {
  line1: '200 Park Avenue',
  city: 'New York',
  state: 'NY',
  postalCode: '10166',
};

const ADVISOR = { name: 'Alex Morgan', role: 'ADVISOR' };
const SUPERVISING_PRINCIPAL = { name: 'Priya Shah', role: 'SUPERVISING_PRINCIPAL' };
const TAX_OPERATIONS = { name: 'Maya Patel', role: 'TAX_OPERATIONS' };
const ROLE_NAME = {
  ADVISOR: 'Alex Morgan',
  SUPERVISING_PRINCIPAL: 'Priya Shah',
  OPERATIONS: 'Sam Rivera',
  TAX_OPERATIONS: 'Maya Patel',
};
const ROLE_LABEL = {
  ADVISOR: 'Advisor',
  SUPERVISING_PRINCIPAL: 'Supervising Principal',
  OPERATIONS: 'Operations',
  TAX_OPERATIONS: 'Tax Operations',
};

function freshState() {
  return {
    clientId: CLIENT_ID,
    clientName: 'Jordan Lee',
    originalAddress: { ...ORIGINAL },
    proposedAddress: { ...OUT_OF_STATE_NEW },
    submittedAddress: null,
    changeId: null,
    earlierHistory: null,
    lastAttempt: null,
    historyLengthBeforeAttempt: null,
    confirmation: null,
  };
}
let S = freshState();

function resetState(ctx) {
  S = freshState();
  try {
    ctx.__req36 = S;
  } catch {
    /* module state still works */
  }
  return S;
}

const baseOf = (ctx) => String(ctx.baseUrl || '').replace(/\/$/, '');
const clone = (v) => JSON.parse(JSON.stringify(v));
const norm = (s) =>
  String(s || '')
    .replace(/\s+/g, ' ')
    .trim();
const includesCI = (hay, needle) => norm(hay).toLowerCase().includes(String(needle).toLowerCase());

function addressEqual(a, b) {
  if (!a || !b) return false;
  return (
    norm(a.line1) === norm(b.line1) &&
    norm(a.city) === norm(b.city) &&
    norm(a.state).toUpperCase() === norm(b.state).toUpperCase() &&
    norm(a.postalCode) === norm(b.postalCode)
  );
}
const fmtAddr = (a) => (a ? `${a.line1}, ${a.city}, ${a.state} ${a.postalCode}` : '(none)');

async function api(ctx, method, path, body) {
  const opts = { method, headers: { 'content-type': 'application/json' } };
  if (body !== undefined) opts.data = body;
  const res = await ctx.page.request.fetch(baseOf(ctx) + path, opts);
  let json = null;
  try {
    json = await res.json();
  } catch {
    json = null;
  }
  return { status: res.status(), ok: res.status() >= 200 && res.status() < 300, body: json };
}

async function fetchView(ctx) {
  const r = await api(ctx, 'GET', `/api/clients/${S.clientId}`);
  ctx.assert(
    r.ok,
    `Could not load client ${S.clientId}: HTTP ${r.status} ${JSON.stringify(r.body)}`,
  );
  return r.body;
}

async function fetchClients(ctx) {
  const r = await api(ctx, 'GET', '/api/clients');
  ctx.assert(r.ok, `Could not load client list: HTTP ${r.status} ${JSON.stringify(r.body)}`);
  return r.body.clients || [];
}

function findChange(view) {
  return (
    view.addressChanges.find((c) => c.id === S.changeId) ||
    view.addressChanges.find((c) => c.changesState) ||
    view.addressChanges[0]
  );
}

async function currentChange(ctx) {
  const view = await fetchView(ctx);
  return { view, change: findChange(view) };
}

async function createOutOfStateViaApi(ctx) {
  const r = await api(ctx, 'POST', `/api/clients/${S.clientId}/address-changes`, {
    actor: ADVISOR,
    proposedAddress: OUT_OF_STATE_NEW,
  });
  ctx.assert(
    r.status === 201,
    `Setup: Advisor could not submit out-of-state address: HTTP ${r.status} ${JSON.stringify(r.body)}`,
  );
  const change = r.body.addressChanges[0];
  S.changeId = change.id;
  S.originalAddress = clone(change.previousAddress);
  S.proposedAddress = clone(change.proposedAddress);
  S.earlierHistory = clone(change.history);
  return change;
}

async function approveViaApi(ctx, actor) {
  const before = await currentChange(ctx);
  S.historyLengthBeforeAttempt = before.change ? before.change.history.length : null;
  const r = await api(ctx, 'POST', `/api/address-changes/${S.changeId}/approve`, { actor });
  S.lastAttempt = { status: r.status, ok: r.ok, body: r.body, via: 'api', actor: clone(actor) };
  return r;
}

// Bring this client's out-of-state change to the requested stage, creating it if needed.
// Idempotent, so the mid-scenario Given in T09 can reuse it.
async function ensureStage(ctx, stage) {
  let { change } = await currentChange(ctx);
  const usable =
    change && change.changesState && !addressEqual(change.previousAddress, change.proposedAddress);
  if (!usable) {
    change = await createOutOfStateViaApi(ctx);
  } else {
    S.changeId = change.id;
    S.originalAddress = clone(change.previousAddress);
    S.proposedAddress = clone(change.proposedAddress);
    if (!S.earlierHistory) S.earlierHistory = clone(change.history);
  }
  if (stage === 'second' && change.status === 'PENDING_PRINCIPAL_APPROVAL') {
    const r = await approveViaApi(ctx, SUPERVISING_PRINCIPAL);
    ctx.assert(
      r.ok,
      `Setup: Supervising Principal approval failed: HTTP ${r.status} ${JSON.stringify(r.body)}`,
    );
    ({ change } = await currentChange(ctx));
  } else if (stage === 'effective') {
    if (change.status === 'PENDING_PRINCIPAL_APPROVAL') {
      const r = await approveViaApi(ctx, SUPERVISING_PRINCIPAL);
      ctx.assert(
        r.ok,
        `Setup: Supervising Principal approval failed: HTTP ${r.status} ${JSON.stringify(r.body)}`,
      );
      ({ change } = await currentChange(ctx));
    }
    if (change && change.status === 'PENDING_TAX_OPERATIONS_APPROVAL') {
      const r = await approveViaApi(ctx, TAX_OPERATIONS);
      ctx.assert(
        r.ok,
        `Setup: Tax Operations approval failed: HTTP ${r.status} ${JSON.stringify(r.body)}`,
      );
      ({ change } = await currentChange(ctx));
    }
  }
  if (change) {
    S.changeId = change.id;
    S.originalAddress = clone(change.previousAddress);
    S.proposedAddress = clone(change.proposedAddress);
  }
  return change;
}

async function setRole(ctx, role) {
  await ctx.page.locator('#acting-as').selectOption(role);
  await ctx.page.waitForFunction(
    ({ val, name }) =>
      document.querySelector('#acting-as')?.value === val &&
      (document.querySelector('.user-name')?.textContent || '').includes(name),
    { val: role, name: ROLE_NAME[role] },
  );
}

async function openClientPage(ctx, role) {
  await ctx.page.goto(`${baseOf(ctx)}/clients/${S.clientId}`);
  await ctx.page.getByTestId('effective-address').waitFor();
  if (role) {
    await setRole(ctx, role);
    await ctx.page.getByTestId('effective-address').waitFor();
  }
  return ctx.page.getByTestId('effective-address');
}

async function ensureOnClientPage(ctx) {
  if (!ctx.page.url().includes(`/clients/${S.clientId}`)) {
    return openClientPage(ctx);
  }
  const el = ctx.page.getByTestId('effective-address');
  await el.waitFor();
  return el;
}

async function openClientList(ctx) {
  await ctx.page.goto(`${baseOf(ctx)}/clients`);
  await ctx.page.getByRole('heading', { name: 'Clients' }).waitFor();
  await ctx.page.locator('table').waitFor();
}

async function ensureOnClientList(ctx) {
  const path = new URL(ctx.page.url()).pathname;
  if (path !== '/clients' && path !== '/') await openClientList(ctx);
  else await ctx.page.getByRole('heading', { name: 'Clients' }).waitFor();
}

function changeCard(ctx) {
  return ctx.page.locator(`article[aria-label="Address change ${S.changeId}"]`);
}

async function stepItems(ctx) {
  const lis = changeCard(ctx).locator('ol.steps > li');
  const count = await lis.count();
  const items = [];
  for (let i = 0; i < count; i++) {
    const li = lis.nth(i);
    items.push({
      text: norm(await li.innerText()),
      label: norm(await li.locator('.step-label').innerText()),
      className: (await li.getAttribute('class')) || '',
      current: await li.getAttribute('aria-current'),
    });
  }
  return items;
}

async function fillAddressForm(ctx, addr, onlyState) {
  if (!onlyState) {
    await ctx.page.locator('#new-address-line1').fill(addr.line1);
    await ctx.page.locator('#new-address-city').fill(addr.city);
    await ctx.page.locator('#new-address-postalCode').fill(addr.postalCode);
  }
  await ctx.page.locator('#new-address-state').selectOption(addr.state);
}

async function submitAddressFormViaUi(ctx, addr) {
  S.submittedAddress = clone(addr);
  await fillAddressForm(ctx, addr);
  await ctx.page.getByRole('button', { name: 'Submit address change' }).click();
  await ctx.page.locator('.notice').first().waitFor({ state: 'visible' });
  S.confirmation = norm(await ctx.page.locator('.notice').first().innerText());
  const { change } = await currentChange(ctx);
  if (change) {
    // For a same-state change there may be no out-of-state change; remember the latest submitted one.
    S.changeId = change.id;
    S.originalAddress = clone(change.previousAddress);
    S.proposedAddress = clone(change.proposedAddress);
  }
}

async function approveViaUi(ctx, role, actor) {
  await openClientPage(ctx, role);
  const card = changeCard(ctx);
  await card.scrollIntoViewIfNeeded();
  await card.getByRole('button', { name: 'Approve address change' }).click();
  await ctx.page.locator('.notice').first().waitFor({ state: 'visible' });
  S.confirmation = norm(await ctx.page.locator('.notice').first().innerText());
  S.lastAttempt = { status: 200, ok: true, body: { via: 'ui', actor }, via: 'ui' };
  const { change } = await currentChange(ctx);
  if (change) {
    S.changeId = change.id;
    S.originalAddress = clone(change.previousAddress);
    S.proposedAddress = clone(change.proposedAddress);
  }
}

async function attemptApprovalViaApi(ctx, actor) {
  if (!S.changeId) {
    const { change } = await currentChange(ctx);
    if (change) S.changeId = change.id;
  }
  const r = await approveViaApi(ctx, actor);
  return r;
}

async function assertEffectiveAddress(ctx, expected, label) {
  const { view } = await currentChange(ctx);
  ctx.assert(
    addressEqual(view.client.effectiveAddress, expected),
    `${label}: expected effective address ${fmtAddr(expected)}, got ${fmtAddr(view.client.effectiveAddress)}`,
  );
  const el = await ensureOnClientPage(ctx);
  const shown = norm(await el.innerText());
  ctx.assert(
    includesCI(shown, expected.line1) &&
      includesCI(shown, expected.city) &&
      includesCI(shown, expected.state) &&
      includesCI(shown, expected.postalCode),
    `${label}: mailing address shown is "${shown}", expected it to contain ${fmtAddr(expected)}`,
  );
}

async function assertApprovalRefused(ctx, label) {
  ctx.assert(S.lastAttempt, `${label}: no approval attempt was recorded`);
  const a = S.lastAttempt;
  ctx.assert(
    a.status >= 400,
    `${label}: approval unexpectedly succeeded (HTTP ${a.status}) ${JSON.stringify(a.body)}`,
  );
  const message =
    (a.body && a.body.error && a.body.error.message) ||
    (a.body && a.body.error && a.body.error.code) ||
    '';
  ctx.assert(!!message, `${label}: refusal carried no error message (HTTP ${a.status})`);
  if (S.historyLengthBeforeAttempt !== null && S.historyLengthBeforeAttempt !== undefined) {
    const { change } = await currentChange(ctx);
    ctx.assert(
      change && change.history.length === S.historyLengthBeforeAttempt,
      `${label}: history changed despite refusal (now ${change ? change.history.length : 'none'} entries, was ${S.historyLengthBeforeAttempt})`,
    );
  }
}

function statesEffective(text) {
  const stripped = norm(text)
    .replace(/not effective/gi, '')
    .replace(/n't[^.]*effective/gi, '')
    .replace(/no longer effective/gi, '');
  return (
    /is (now )?effective/i.test(stripped) ||
    /becomes effective/i.test(stripped) ||
    /address is effective/i.test(stripped)
  );
}

// ---- shared run functions ----

const givenNjClient = async (ctx) => {
  resetState(ctx);
  const view = await fetchView(ctx);
  ctx.assert(
    view.client.effectiveAddress.state.toUpperCase() === 'NJ',
    `Setup client must start in NJ, got ${fmtAddr(view.client.effectiveAddress)}`,
  );
  S.originalAddress = clone(view.client.effectiveAddress);
  S.clientName = view.client.name;
  await openClientPage(ctx, 'ADVISOR');
};

const givenWaitingFirst = async (ctx) => {
  resetState(ctx);
  await ensureStage(ctx, 'first');
};

const givenApprovedByPrincipal = async (ctx) => {
  // Fresh scenarios reset state; T09's mid-scenario Given must not lose the change it created.
  const atStart = !S.changeId;
  if (atStart) resetState(ctx);
  await ensureStage(ctx, 'second');
};

const givenApprovedByPrincipalWaitingTax = async (ctx) => {
  resetState(ctx);
  await ensureStage(ctx, 'second');
};

const approveFirstViaUi = async (ctx) => {
  await approveViaUi(ctx, 'SUPERVISING_PRINCIPAL', SUPERVISING_PRINCIPAL);
};

const approveSecondViaUi = async (ctx) => {
  await approveViaUi(ctx, 'TAX_OPERATIONS', TAX_OPERATIONS);
};

const effectiveStillCurrent = async (ctx) => {
  await assertEffectiveAddress(
    ctx,
    S.originalAddress || ORIGINAL,
    "Client's effective address is still the current address",
  );
};

const effectiveIsProposed = async (ctx) => {
  await assertEffectiveAddress(
    ctx,
    S.proposedAddress || OUT_OF_STATE_NEW,
    "Client's effective address is the proposed address",
  );
};

const secondApprovalRefused = async (ctx) => {
  await assertApprovalRefused(ctx, 'The second approval is refused');
  const { change } = await currentChange(ctx);
  ctx.assert(
    change && change.status === 'PENDING_TAX_OPERATIONS_APPROVAL',
    `Second approval refused but change is now ${change ? change.status : 'missing'}, expected it to still wait for Tax Operations`,
  );
};

const approvalRefusedGeneric = async (ctx) => {
  await assertApprovalRefused(ctx, 'The approval is refused');
};

export default [
  {
    patterns: ['a client with a mailing address in NJ'],
    run: givenNjClient,
  },
  {
    patterns: ['an Advisor submits a valid address in the same state for that client'],
    run: async (ctx) => {
      await openClientPage(ctx, 'ADVISOR');
      await submitAddressFormViaUi(ctx, SAME_STATE_NEW);
    },
  },
  {
    patterns: ["the client's effective address is the new address"],
    run: async (ctx) => {
      await assertEffectiveAddress(
        ctx,
        S.submittedAddress || SAME_STATE_NEW,
        "Client's effective address is the new address",
      );
    },
  },
  {
    patterns: ['the change has no approval step'],
    run: async (ctx) => {
      await ensureOnClientPage(ctx);
      const items = await stepItems(ctx);
      ctx.assert(items.length > 0, 'No progress steps shown for the same-state change');
      ctx.assert(
        !items.some((s) => /approval/i.test(s.label)),
        `Same-state change unexpectedly shows an approval step: ${items.map((s) => s.text).join(' | ')}`,
      );
      const { change } = await currentChange(ctx);
      ctx.assert(
        change && change.status === 'EFFECTIVE',
        `Same-state change status is ${change && change.status}, expected EFFECTIVE`,
      );
      ctx.assert(
        !change.history.some((e) => e.action === 'Approved'),
        'Same-state change unexpectedly has an approval in its history',
      );
    },
  },
  {
    patterns: ['the change has no flagged documents'],
    run: async (ctx) => {
      await ensureOnClientPage(ctx);
      const docs = changeCard(ctx).locator('.docs');
      ctx.assert(
        (await docs.count()) === 0,
        'Same-state change unexpectedly shows flagged tax documents',
      );
      const { change } = await currentChange(ctx);
      ctx.assert(
        change && Array.isArray(change.flaggedDocuments) && change.flaggedDocuments.length === 0,
        `Same-state change flagged documents: ${JSON.stringify(change && change.flaggedDocuments)}`,
      );
    },
  },
  {
    patterns: ['an Advisor submits a valid address in a different state for that client'],
    run: async (ctx) => {
      await openClientPage(ctx, 'ADVISOR');
      await submitAddressFormViaUi(ctx, OUT_OF_STATE_NEW);
    },
  },
  {
    patterns: ['the change is held for Supervising Principal approval first'],
    run: async (ctx) => {
      await ensureOnClientPage(ctx);
      const { change } = await currentChange(ctx);
      ctx.assert(
        change && change.status === 'PENDING_PRINCIPAL_APPROVAL',
        `Change status is ${change && change.status}, expected to be held for Supervising Principal approval first`,
      );
      const items = await stepItems(ctx);
      const principal = items.find((s) => /Supervising Principal approval/.test(s.text));
      const tax = items.find((s) => /Tax Operations approval/.test(s.text));
      ctx.assert(
        principal && tax,
        `Approval steps not shown in order: ${items.map((s) => s.text).join(' | ')}`,
      );
      ctx.assert(
        principal.className.includes('is-current') && principal.current === 'step',
        `Supervising Principal step is not the current stage: "${principal.text}" (${principal.className})`,
      );
      const locked = norm(await changeCard(ctx).locator('.locked').first().innerText());
      ctx.assert(
        includesCI(locked, 'Supervising Principal'),
        `Change card does not say it waits for Supervising Principal approval: "${locked}"`,
      );
    },
  },
  {
    patterns: ['the two tax documents are flagged'],
    run: async (ctx) => {
      await ensureOnClientPage(ctx);
      const items = changeCard(ctx).locator('.doc-list li');
      const count = await items.count();
      ctx.assert(
        count === 2,
        `Expected two flagged tax documents on the change card, found ${count}`,
      );
      const texts = await items.allInnerTexts();
      const joined = texts.join(' | ');
      ctx.assert(
        includesCI(joined, 'State tax residency certification') &&
          includesCI(joined, 'State withholding election form'),
        `Flagged documents shown are: ${joined}`,
      );
      const { change } = await currentChange(ctx);
      ctx.assert(
        change && change.flaggedDocuments.length === 2,
        `API flaggedDocuments: ${JSON.stringify(change && change.flaggedDocuments)}`,
      );
    },
  },
  {
    patterns: ["the client's effective address is still the current address"],
    run: effectiveStillCurrent,
  },
  {
    patterns: ['an out-of-state address change waiting for the first approval'],
    run: givenWaitingFirst,
  },
  {
    patterns: ['a Supervising Principal gives the first approval'],
    run: approveFirstViaUi,
  },
  {
    patterns: ['the change is held for Tax Operations approval'],
    run: async (ctx) => {
      await ensureOnClientPage(ctx);
      const { change } = await currentChange(ctx);
      ctx.assert(
        change && change.status === 'PENDING_TAX_OPERATIONS_APPROVAL',
        `Change status is ${change && change.status}, expected held for Tax Operations approval`,
      );
      const items = await stepItems(ctx);
      const principal = items.find((s) => /Supervising Principal approval/.test(s.text));
      const tax = items.find((s) => /Tax Operations approval/.test(s.text));
      ctx.assert(
        principal && tax,
        `Approval steps not shown: ${items.map((s) => s.text).join(' | ')}`,
      );
      ctx.assert(
        principal.className.includes('is-done'),
        `Supervising Principal step should be done, got "${principal.text}" (${principal.className})`,
      );
      ctx.assert(
        tax.className.includes('is-current') && tax.current === 'step',
        `Tax Operations step is not the current stage: "${tax.text}" (${tax.className})`,
      );
      const locked = norm(await changeCard(ctx).locator('.locked').first().innerText());
      ctx.assert(
        includesCI(locked, 'Tax Operations'),
        `Change card does not say it waits for Tax Operations approval: "${locked}"`,
      );
    },
  },
  {
    patterns: ['an out-of-state address change approved by a Supervising Principal'],
    run: givenApprovedByPrincipal,
  },
  {
    patterns: ['a Tax Operations user gives the second approval'],
    run: approveSecondViaUi,
  },
  {
    patterns: ["the client's effective address is the proposed address"],
    run: effectiveIsProposed,
  },
  {
    patterns: ['the same person attempts the second approval acting as Tax Operations'],
    run: async (ctx) => {
      // The first approver (Priya Shah, Supervising Principal) acting as Tax Operations.
      await attemptApprovalViaApi(ctx, {
        name: SUPERVISING_PRINCIPAL.name,
        role: 'TAX_OPERATIONS',
      });
      await openClientPage(ctx, 'TAX_OPERATIONS');
    },
  },
  {
    patterns: ['the second approval is refused'],
    run: secondApprovalRefused,
  },
  {
    patterns: ['an out-of-state address change with both approvals complete'],
    run: async (ctx) => {
      resetState(ctx);
      await ensureStage(ctx, 'effective');
    },
  },
  {
    patterns: ['the change history is viewed'],
    run: async (ctx) => {
      await openClientPage(ctx, 'ADVISOR');
      const history = changeCard(ctx).locator('section.history');
      await history.scrollIntoViewIfNeeded();
      await history.waitFor();
    },
  },
  {
    patterns: ["both approvals are shown in order with the approver's name, role and time"],
    run: async (ctx) => {
      await ensureOnClientPage(ctx);
      const { change } = await currentChange(ctx);
      const apiApprovals = change.history.filter((e) => e.action === 'Approved');
      ctx.assert(
        apiApprovals.length === 2,
        `Expected two recorded approvals, got ${apiApprovals.length}`,
      );
      ctx.assert(
        apiApprovals[0].role === 'SUPERVISING_PRINCIPAL' &&
          apiApprovals[1].role === 'TAX_OPERATIONS',
        `Approval order/roles wrong: ${apiApprovals.map((e) => `${e.actor}/${e.role}`).join(' then ')}`,
      );
      const lis = changeCard(ctx).locator('section.history ol.timeline > li');
      const count = await lis.count();
      const shown = [];
      for (let i = 0; i < count; i++) {
        const li = lis.nth(i);
        const heading = norm(await li.locator('.timeline-hd b').innerText());
        if (heading === 'Approved') {
          shown.push({
            index: i,
            text: norm(await li.innerText()),
            time: norm(await li.locator('time').innerText()),
          });
        }
      }
      ctx.assert(
        shown.length === 2,
        `History shows ${shown.length} approval entries, expected both approvals`,
      );
      ctx.assert(
        shown[0].index < shown[1].index,
        'Approvals are not shown in order in the history',
      );
      for (let i = 0; i < 2; i++) {
        const expected = apiApprovals[i];
        ctx.assert(
          includesCI(shown[i].text, expected.actor),
          `Approval ${i + 1} in history does not show approver name ${expected.actor}: "${shown[i].text}"`,
        );
        ctx.assert(
          includesCI(shown[i].text, ROLE_LABEL[expected.role]),
          `Approval ${i + 1} in history does not show approver role ${ROLE_LABEL[expected.role]}: "${shown[i].text}"`,
        );
        ctx.assert(
          shown[i].time.length > 0 && /\d/.test(shown[i].time),
          `Approval ${i + 1} in history shows no time: "${shown[i].text}"`,
        );
      }
    },
  },
  {
    patterns: ['earlier history entries are unchanged'],
    run: async (ctx) => {
      ctx.assert(
        S.earlierHistory && S.earlierHistory.length > 0,
        'No earlier history snapshot was captured',
      );
      const { change } = await currentChange(ctx);
      ctx.assert(
        JSON.stringify(change.history.slice(0, S.earlierHistory.length)) ===
          JSON.stringify(S.earlierHistory),
        `Earlier history entries changed. Was ${JSON.stringify(S.earlierHistory)}, now ${JSON.stringify(change.history.slice(0, S.earlierHistory.length))}`,
      );
      await ensureOnClientPage(ctx);
      const headings = await changeCard(ctx)
        .locator('section.history .timeline-hd b')
        .allInnerTexts();
      const shownActions = headings.map((h) => norm(h));
      const expectedActions = S.earlierHistory.map((e) => e.action);
      ctx.assert(
        JSON.stringify(shownActions.slice(0, expectedActions.length)) ===
          JSON.stringify(expectedActions),
        `Earlier history entries shown changed. Expected first entries ${expectedActions.join(' | ')}, got ${shownActions.join(' | ')}`,
      );
    },
  },
  {
    patterns: ['a user who is not a Supervising Principal attempts the first approval'],
    run: async (ctx) => {
      await attemptApprovalViaApi(ctx, ADVISOR);
      await openClientPage(ctx, 'ADVISOR');
    },
  },
  {
    patterns: ['the first approval is refused'],
    run: async (ctx) => {
      await assertApprovalRefused(ctx, 'The first approval is refused');
      const { change } = await currentChange(ctx);
      ctx.assert(
        change && change.status === 'PENDING_PRINCIPAL_APPROVAL',
        `First approval refused but change is now ${change ? change.status : 'missing'}, expected still waiting for Supervising Principal`,
      );
    },
  },
  {
    patterns: ['a user who is not Tax Operations attempts the second approval'],
    run: async (ctx) => {
      await attemptApprovalViaApi(ctx, ADVISOR);
      await openClientPage(ctx, 'ADVISOR');
    },
  },
  {
    patterns: ['a Tax Operations user views the change'],
    run: async (ctx) => {
      await openClientPage(ctx, 'TAX_OPERATIONS');
      await changeCard(ctx).scrollIntoViewIfNeeded();
    },
  },
  {
    patterns: ['the approval action for the first stage is not shown to that user'],
    run: async (ctx) => {
      const card = changeCard(ctx);
      ctx.assert(
        (await card.getByRole('button', { name: 'Approve address change' }).count()) === 0,
        'Approval action for the first stage is shown to a Tax Operations user',
      );
      const locked = norm(await card.locator('.locked').first().innerText());
      ctx.assert(
        includesCI(locked, 'Supervising Principal'),
        `Card does not indicate the first stage waits for Supervising Principal: "${locked}"`,
      );
    },
  },
  {
    patterns: ['the change has been approved by a Supervising Principal'],
    run: givenApprovedByPrincipal,
  },
  {
    patterns: ['a Supervising Principal views the change'],
    run: async (ctx) => {
      await openClientPage(ctx, 'SUPERVISING_PRINCIPAL');
      await changeCard(ctx).scrollIntoViewIfNeeded();
    },
  },
  {
    patterns: ['the approval action for the second stage is not shown to that user'],
    run: async (ctx) => {
      const card = changeCard(ctx);
      ctx.assert(
        (await card.getByRole('button', { name: 'Approve address change' }).count()) === 0,
        'Approval action for the second stage is shown to a Supervising Principal',
      );
      const locked = norm(await card.locator('.locked').first().innerText());
      ctx.assert(
        includesCI(locked, 'Tax Operations'),
        `Card does not indicate the second stage waits for Tax Operations: "${locked}"`,
      );
    },
  },
  {
    patterns: ['a Tax Operations user attempts the second approval'],
    run: async (ctx) => {
      await attemptApprovalViaApi(ctx, TAX_OPERATIONS);
      await openClientPage(ctx, 'TAX_OPERATIONS');
    },
  },
  {
    patterns: ['the approval is refused'],
    run: approvalRefusedGeneric,
  },
  {
    patterns: ['an out-of-state address change that has become effective after both approvals'],
    run: async (ctx) => {
      resetState(ctx);
      const change = await ensureStage(ctx, 'effective');
      ctx.assert(
        change && change.status === 'EFFECTIVE',
        `Setup change is ${change && change.status}, expected EFFECTIVE`,
      );
    },
  },
  {
    patterns: ['a Tax Operations user attempts approval again'],
    run: async (ctx) => {
      await attemptApprovalViaApi(ctx, TAX_OPERATIONS);
      await openClientPage(ctx, 'TAX_OPERATIONS');
    },
  },
  {
    patterns: [
      'an out-of-state address change approved by a Supervising Principal and waiting for Tax Operations approval',
    ],
    run: givenApprovedByPrincipalWaitingTax,
  },
  {
    patterns: ['an Advisor submits another address change for that client'],
    run: async (ctx) => {
      const before = await currentChange(ctx);
      S.historyLengthBeforeAttempt = null;
      const r = await api(ctx, 'POST', `/api/clients/${S.clientId}/address-changes`, {
        actor: ADVISOR,
        proposedAddress: ANOTHER_OUT_OF_STATE,
      });
      S.lastAttempt = { status: r.status, ok: r.ok, body: r.body, via: 'api', actor: ADVISOR };
      void before;
      await openClientPage(ctx, 'ADVISOR');
    },
  },
  {
    patterns: ['the new change is refused until both approvals complete'],
    run: async (ctx) => {
      ctx.assert(S.lastAttempt, 'No second submission attempt was recorded');
      ctx.assert(
        S.lastAttempt.status >= 400,
        `Another address change was unexpectedly accepted: HTTP ${S.lastAttempt.status} ${JSON.stringify(S.lastAttempt.body)}`,
      );
      await ensureOnClientPage(ctx);
      const form = ctx.page.locator('section[aria-label="Change mailing address"]');
      const text = norm(await form.innerText());
      ctx.assert(
        includesCI(text, 'waiting for approval'),
        `Client page form does not say another change must wait: "${text}"`,
      );
      const { change } = await currentChange(ctx);
      ctx.assert(
        change && change.status === 'PENDING_TAX_OPERATIONS_APPROVAL',
        `Original change is ${change && change.status}, expected still waiting for Tax Operations`,
      );
    },
  },
  {
    patterns: ['the client still has only one change waiting for approval'],
    run: async (ctx) => {
      const { view } = await currentChange(ctx);
      const pending = view.addressChanges.filter((c) => c.status !== 'EFFECTIVE');
      ctx.assert(
        pending.length === 1 && pending[0].id === S.changeId,
        `Client has ${pending.length} waiting changes (${pending.map((c) => c.id).join(', ')}), expected only ${S.changeId}`,
      );
      const clients = await fetchClients(ctx);
      const row = clients.find((c) => c.id === S.clientId);
      ctx.assert(
        row && row.pendingChangeStatus === 'PENDING_TAX_OPERATIONS_APPROVAL',
        `Client list entry for ${S.clientId} reports pending status ${row && row.pendingChangeStatus}`,
      );
    },
  },
  {
    patterns: ['an Advisor is preparing an address change for a client'],
    run: async (ctx) => {
      resetState(ctx);
      const view = await fetchView(ctx);
      S.originalAddress = clone(view.client.effectiveAddress);
      S.clientName = view.client.name;
      await openClientPage(ctx, 'ADVISOR');
      ctx.assert(
        (await ctx.page.locator('#new-address-state').count()) === 1,
        'Address change form is not shown to the Advisor',
      );
    },
  },
  {
    patterns: ["the Advisor chooses a state different from the client's current state"],
    run: async (ctx) => {
      const different = S.originalAddress.state.toUpperCase() === 'NY' ? 'TX' : 'NY';
      S.submittedAddress = { ...OUT_OF_STATE_NEW, state: different };
      await fillAddressForm(ctx, {
        line1: '350 West 42nd Street',
        city: 'New York',
        state: different,
        postalCode: '10036',
      });
      await ctx.page.locator('.route-hint').waitFor();
    },
  },
  {
    patterns: [
      'the form shows the change waits for Supervising Principal approval first and then Tax Operations approval',
    ],
    run: async (ctx) => {
      const form = ctx.page.locator('section[aria-label="Change mailing address"]');
      const hint = norm(await form.locator('.route-hint').innerText());
      const sp = hint.toLowerCase().indexOf('supervising principal');
      const tax = hint.toLowerCase().indexOf('tax operations');
      ctx.assert(
        sp !== -1 && tax !== -1 && sp < tax,
        `Form does not show Supervising Principal approval first and then Tax Operations approval: "${hint}"`,
      );
      ctx.assert(
        /first/.test(hint.toLowerCase().slice(0, tax)),
        `Form does not say the Supervising Principal approval comes first: "${hint}"`,
      );
    },
  },
  {
    patterns: ['the form shows the new address is not effective until both approvals complete'],
    run: async (ctx) => {
      const form = ctx.page.locator('section[aria-label="Change mailing address"]');
      const hint = norm(await form.locator('.route-hint').innerText());
      ctx.assert(
        /not effective until both approvals/i.test(hint),
        `Form does not show the new address is not effective until both approvals complete: "${hint}"`,
      );
    },
  },
  {
    patterns: ['the change is viewed'],
    run: async (ctx) => {
      await openClientPage(ctx, 'ADVISOR');
      await changeCard(ctx).scrollIntoViewIfNeeded();
    },
  },
  {
    patterns: ['the Supervising Principal step is shown before the Tax Operations step'],
    run: async (ctx) => {
      await ensureOnClientPage(ctx);
      const items = await stepItems(ctx);
      const sp = items.findIndex((s) => /Supervising Principal approval/.test(s.text));
      const tax = items.findIndex((s) => /Tax Operations approval/.test(s.text));
      ctx.assert(
        sp !== -1 && tax !== -1,
        `Approval steps not shown: ${items.map((s) => s.text).join(' | ')}`,
      );
      ctx.assert(
        sp < tax,
        `Supervising Principal step is not before Tax Operations step: ${items.map((s) => s.text).join(' | ')}`,
      );
    },
  },
  {
    patterns: ['the Tax Operations step is marked as the current stage'],
    run: async (ctx) => {
      const items = await stepItems(ctx);
      const tax = items.find((s) => /Tax Operations approval/.test(s.text));
      ctx.assert(tax, 'Tax Operations step not shown');
      ctx.assert(
        tax.className.includes('is-current') && tax.current === 'step',
        `Tax Operations step is not marked as current: "${tax.text}" (${tax.className}, aria-current=${tax.current})`,
      );
    },
  },
  {
    patterns: ['the effective step is marked as upcoming'],
    run: async (ctx) => {
      const items = await stepItems(ctx);
      const eff = items.find((s) => /^(In effect|Effective)\b/.test(s.text));
      ctx.assert(eff, `Effective step not shown: ${items.map((s) => s.text).join(' | ')}`);
      ctx.assert(
        eff.className.includes('is-upcoming') && eff.current !== 'step',
        `Effective step is not marked as upcoming: "${eff.text}" (${eff.className})`,
      );
    },
  },
  {
    patterns: [
      'the confirmation shows the first approval is recorded without stating the new address is effective',
    ],
    run: async (ctx) => {
      const notices = ctx.page.locator('.notice');
      ctx.assert((await notices.count()) > 0, 'No confirmation shown after the first approval');
      const text = norm(await notices.first().innerText());
      ctx.assert(
        /approved/i.test(text),
        `Confirmation does not show the first approval is recorded: "${text}"`,
      );
      ctx.assert(
        includesCI(text, 'Tax Operations'),
        `Confirmation does not show the change next waits for Tax Operations: "${text}"`,
      );
      ctx.assert(
        !statesEffective(text),
        `First-approval confirmation states the new address is effective: "${text}"`,
      );
    },
  },
  {
    patterns: ['the confirmation states the new address is effective'],
    run: async (ctx) => {
      const notices = ctx.page.locator('.notice');
      ctx.assert((await notices.count()) > 0, 'No confirmation shown after the second approval');
      const text = norm(await notices.first().innerText());
      ctx.assert(
        statesEffective(text),
        `Confirmation does not state the new address is effective: "${text}"`,
      );
      const { view } = await currentChange(ctx);
      ctx.assert(
        addressEqual(view.client.effectiveAddress, S.proposedAddress),
        `Confirmation says effective but API address is ${fmtAddr(view.client.effectiveAddress)}, expected proposed ${fmtAddr(S.proposedAddress)}`,
      );
    },
  },
  {
    patterns: ['the application is open'],
    run: async (ctx) => {
      resetState(ctx);
      await ctx.page.goto(`${baseOf(ctx)}/clients`);
      await ctx.page.getByRole('heading', { name: 'Clients' }).waitFor();
    },
  },
  {
    patterns: ['a user views the acting role picker'],
    run: async (ctx) => {
      if (!ctx.page.url().includes('/clients')) {
        await ctx.page.goto(`${baseOf(ctx)}/clients`);
        await ctx.page.getByRole('heading', { name: 'Clients' }).waitFor();
      }
      await ctx.page.locator('#acting-as').waitFor();
    },
  },
  {
    patterns: ['Tax Operations is offered as an acting role'],
    run: async (ctx) => {
      const picker = ctx.page.locator('#acting-as');
      ctx.assert((await picker.count()) === 1, 'Acting role picker not found');
      const option = picker.locator('option', { hasText: 'Tax Operations' });
      ctx.assert(
        (await option.count()) >= 1,
        'Tax Operations is not offered in the acting role picker',
      );
      const value = await option.first().getAttribute('value');
      ctx.assert(
        value === 'TAX_OPERATIONS',
        `Tax Operations option value is "${value}", expected TAX_OPERATIONS`,
      );
    },
  },
  {
    patterns: ['a Tax Operations user submits the second approval'],
    run: async (ctx) => {
      const r = await attemptApprovalViaApi(ctx, TAX_OPERATIONS);
      ctx.assert(
        r.ok,
        `Tax Operations approval submission failed: HTTP ${r.status} ${JSON.stringify(r.body)}`,
      );
      await openClientPage(ctx, 'TAX_OPERATIONS');
    },
  },
  {
    patterns: ['the request is not rejected for an unknown role'],
    run: async (ctx) => {
      ctx.assert(S.lastAttempt, 'No approval request was recorded');
      const a = S.lastAttempt;
      const bodyText = JSON.stringify(a.body || {});
      ctx.assert(
        a.status >= 200 && a.status < 300,
        `Request was rejected (HTTP ${a.status}): ${bodyText}`,
      );
      ctx.assert(
        !/unknown role|invalid.*role|unrecognised role|unrecognized role/i.test(bodyText),
        `Request was rejected for an unknown role: ${bodyText}`,
      );
      const { change } = await currentChange(ctx);
      ctx.assert(
        change && change.status === 'EFFECTIVE',
        `After Tax Operations approval the change is ${change && change.status}, expected EFFECTIVE (request accepted)`,
      );
    },
  },
  {
    patterns: ['the client list is loaded'],
    run: async (ctx) => {
      await openClientList(ctx);
    },
  },
  {
    patterns: ['that client is reported as having a change waiting for approval'],
    run: async (ctx) => {
      const clients = await fetchClients(ctx);
      const row = clients.find((c) => c.id === S.clientId);
      ctx.assert(row, `Client ${S.clientId} not reported in the client list API`);
      ctx.assert(
        !!row.pendingChangeStatus,
        `Client ${S.clientId} is reported with pendingChangeStatus=${row.pendingChangeStatus}, expected a waiting change`,
      );
      ctx.assert(
        row.pendingChangeStatus === 'PENDING_TAX_OPERATIONS_APPROVAL',
        `Client ${S.clientId} waiting status is ${row.pendingChangeStatus}, expected waiting for Tax Operations`,
      );
      await ensureOnClientList(ctx);
      const tr = ctx.page.locator('table tbody tr', { hasText: S.clientName });
      ctx.assert(
        (await tr.count()) >= 1,
        `Client ${S.clientName} row not shown in the client list`,
      );
      ctx.assert(
        includesCI(await tr.first().innerText(), 'Awaiting approval'),
        `Client row does not show the change as waiting for approval: "${norm(await tr.first().innerText())}"`,
      );
    },
  },
  {
    patterns: ['a user opens the client list'],
    run: async (ctx) => {
      await openClientList(ctx);
    },
  },
  {
    patterns: ['the summary counts the change as waiting for approval'],
    run: async (ctx) => {
      await ensureOnClientList(ctx);
      const stats = ctx.page.locator('.summary .stat');
      const count = await stats.count();
      let found = null;
      for (let i = 0; i < count; i++) {
        const text = norm(await stats.nth(i).innerText());
        if (includesCI(text, 'Address changes to approve')) found = stats.nth(i);
      }
      ctx.assert(found, 'Client list summary has no "Address changes to approve" count');
      const figure = norm(await found.locator('.figure').innerText());
      ctx.assert(
        figure === '1',
        `Summary counts ${figure} changes waiting for approval, expected 1: "${norm(await found.innerText())}"`,
      );
    },
  },
  {
    patterns: ['the client row shows the change as waiting for approval'],
    run: async (ctx) => {
      await ensureOnClientList(ctx);
      const tr = ctx.page.locator('table tbody tr', { hasText: S.clientName });
      ctx.assert((await tr.count()) >= 1, `Client ${S.clientName} row not shown`);
      const text = norm(await tr.first().innerText());
      ctx.assert(
        includesCI(text, 'Awaiting approval'),
        `Client row does not show the change as waiting for approval: "${text}"`,
      );
    },
  },
  {
    patterns: ['the waiting filter includes that client'],
    run: async (ctx) => {
      await ensureOnClientList(ctx);
      await ctx.page.getByRole('button', { name: /To approve/ }).click();
      const tr = ctx.page.locator('table tbody tr', { hasText: S.clientName });
      await tr.first().waitFor();
      ctx.assert(
        (await tr.count()) >= 1 && includesCI(await tr.first().innerText(), S.clientId),
        `Waiting filter does not include client ${S.clientId} (${S.clientName})`,
      );
    },
  },
  {
    patterns: ['a user searches for that client in global search'],
    run: async (ctx) => {
      await ctx.page.goto(`${baseOf(ctx)}/clients`);
      await ctx.page.getByRole('heading', { name: 'Clients' }).waitFor();
      await ctx.page.locator('.search-trigger').click();
      const box = ctx.page.getByRole('combobox', { name: 'Search clients and applications' });
      await box.waitFor();
      await box.fill(S.clientName);
      await ctx.page.locator('.palette-item', { hasText: S.clientName }).first().waitFor();
    },
  },
  {
    patterns: ['the client result is marked as waiting for someone'],
    run: async (ctx) => {
      const item = ctx.page.locator('.palette-item', { hasText: S.clientName }).first();
      ctx.assert((await item.count()) >= 1, `No global-search result for ${S.clientName}`);
      ctx.assert(
        (await item.locator('i.dot').count()) >= 1,
        `Global-search result for ${S.clientName} is not marked as waiting for someone: "${norm(await item.innerText())}"`,
      );
    },
  },
  {
    patterns: ['a user opens the client page'],
    run: async (ctx) => {
      await openClientPage(ctx);
    },
  },
  {
    patterns: ['the waiting note is shown'],
    run: async (ctx) => {
      await ensureOnClientPage(ctx);
      const note = ctx.page.locator('.pending-note');
      ctx.assert((await note.count()) >= 1, 'No waiting note shown on the client page');
      const text = norm(await note.first().innerText());
      ctx.assert(
        includesCI(text, 'waiting for approval'),
        `Waiting note does not say the change is waiting for approval: "${text}"`,
      );
      ctx.assert(
        !S.changeId || includesCI(text, S.changeId),
        `Waiting note does not name change ${S.changeId}: "${text}"`,
      );
    },
  },
  {
    patterns: ['the mailing address shown is still the current address'],
    run: async (ctx) => {
      await assertEffectiveAddress(
        ctx,
        S.originalAddress || ORIGINAL,
        'Mailing address shown is still the current address',
      );
    },
  },
];
