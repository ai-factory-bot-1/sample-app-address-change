/* eslint-disable -- generated code */

// Helpers shared by the steps below. No imports: ctx.page is Playwright's Page.

const CLIENT_ID = 'C-1001';
const OUT_OF_STATE = {
  line1: '10 Hudson Street',
  city: 'New York',
  state: 'NY',
  postalCode: '10001',
};
const SAME_STATE = {
  line1: '20 Nassau Street',
  city: 'Princeton',
  state: 'NJ',
  postalCode: '08540',
};
const ADVISOR = { name: 'Alex Morgan', role: 'ADVISOR' };
const PRINCIPAL = { name: 'Priya Shah', role: 'SUPERVISING_PRINCIPAL' };
const TAX_OPS = { name: 'Robin Ellis', role: 'TAX_OPERATIONS' };

const clone = (v) => JSON.parse(JSON.stringify(v));
const fmt = (a) => `${a.line1}, ${a.city}, ${a.state} ${a.postalCode}`;
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);

async function api(ctx, method, path, body) {
  const res =
    method === 'GET'
      ? await ctx.page.request.get(ctx.baseUrl + path)
      : await ctx.page.request.post(ctx.baseUrl + path, { data: body });
  let json = null;
  try {
    json = await res.json();
  } catch {
    json = null;
  }
  return { status: res.status(), body: json };
}

async function fetchView(ctx) {
  const { status, body } = await api(ctx, 'GET', `/api/clients/${ctx.clientId || CLIENT_ID}`);
  ctx.assert(status === 200 && body && body.client, `could not load client (status ${status})`);
  return body;
}

function findChange(ctx, view) {
  return view.addressChanges.find((c) => c.id === ctx.changeId) || view.addressChanges[0] || null;
}

async function propose(ctx, proposedAddress) {
  ctx.clientId = ctx.clientId || CLIENT_ID;
  const before = await fetchView(ctx);
  ctx.originalAddress = clone(before.client.effectiveAddress);
  const { status, body } = await api(ctx, 'POST', `/api/clients/${ctx.clientId}/address-changes`, {
    actor: ADVISOR,
    proposedAddress,
  });
  ctx.assert(status === 201 || status === 200, `proposing address change failed (${status})`);
  const change = body.addressChanges[0];
  ctx.changeId = change.id;
  ctx.proposedAddress = clone(proposedAddress);
  ctx.historyAfterRequest = clone(change.history);
  return change;
}

async function approveViaApi(ctx, actor) {
  const { status, body } = await api(ctx, 'POST', `/api/address-changes/${ctx.changeId}/approve`, {
    actor,
  });
  ctx.attemptStatus = status;
  ctx.attemptBody = body;
  return { status, body };
}

async function createOutOfState(ctx) {
  ctx.clientId = CLIENT_ID;
  await propose(ctx, OUT_OF_STATE);
}

async function createPrincipalApproved(ctx) {
  await createOutOfState(ctx);
  const { status } = await approveViaApi(ctx, PRINCIPAL);
  ctx.assert(status === 200, `Supervising Principal approval failed (${status})`);
  const view = await fetchView(ctx);
  ctx.historyAfterPrincipal = clone(findChange(ctx, view).history);
}

async function createFullyApproved(ctx) {
  await createPrincipalApproved(ctx);
  const { status } = await approveViaApi(ctx, TAX_OPS);
  ctx.assert(status === 200, `Tax Operations approval failed (${status})`);
}

async function openClient(ctx) {
  await ctx.page.goto(ctx.baseUrl + `/clients/${ctx.clientId || CLIENT_ID}`);
  await ctx.page
    .locator('[data-testid="effective-address"]')
    .waitFor({ state: 'visible', timeout: 15000 });
}

async function setActingAs(ctx, roleValue) {
  const picker = ctx.page.getByLabel('Acting as');
  await picker.waitFor({ state: 'visible', timeout: 15000 });
  await picker.selectOption(roleValue);
}

function changeCard(ctx) {
  if (ctx.changeId) {
    return ctx.page.getByRole('article', { name: `Address change ${ctx.changeId}` });
  }
  return ctx.page.locator('article[aria-label^="Address change"]').first();
}

async function waitUntil(ctx, fn) {
  for (let i = 0; i < 60; i++) {
    if (await fn()) return true;
    await ctx.page.waitForTimeout(150);
  }
  return false;
}

async function fillAddressForm(ctx, address) {
  await ctx.page.getByLabel('Street address').fill(address.line1);
  await ctx.page.getByLabel('City').fill(address.city);
  await ctx.page.getByLabel('State').selectOption(address.state);
  await ctx.page.getByLabel('ZIP code').fill(address.postalCode);
}

async function uiSubmitOutOfState(ctx) {
  ctx.clientId = CLIENT_ID;
  const before = await fetchView(ctx);
  ctx.originalAddress = clone(before.client.effectiveAddress);
  const beforeCount = before.addressChanges.length;
  await openClient(ctx);
  await setActingAs(ctx, 'ADVISOR');
  await fillAddressForm(ctx, OUT_OF_STATE);
  await ctx.page.getByRole('button', { name: 'Submit address change' }).click();
  const ok = await waitUntil(ctx, async () => {
    const v = await fetchView(ctx);
    return v.addressChanges.length > beforeCount;
  });
  ctx.assert(ok, 'out-of-state submission did not create a change');
  const view = await fetchView(ctx);
  ctx.changeId = view.addressChanges[0].id;
  ctx.proposedAddress = clone(OUT_OF_STATE);
  ctx.historyAfterRequest = clone(view.addressChanges[0].history);
  await ctx.page
    .locator('.notice')
    .first()
    .waitFor({ state: 'visible', timeout: 15000 })
    .catch(() => {});
}

async function uiSubmitSameState(ctx) {
  ctx.clientId = CLIENT_ID;
  const before = await fetchView(ctx);
  ctx.originalAddress = clone(before.client.effectiveAddress);
  const beforeCount = before.addressChanges.length;
  await openClient(ctx);
  await setActingAs(ctx, 'ADVISOR');
  await fillAddressForm(ctx, SAME_STATE);
  await ctx.page.getByRole('button', { name: 'Submit address change' }).click();
  const ok = await waitUntil(ctx, async () => {
    const v = await fetchView(ctx);
    return v.addressChanges.length > beforeCount;
  });
  ctx.assert(ok, 'same-state submission did not create a change');
  const view = await fetchView(ctx);
  ctx.changeId = view.addressChanges[0].id;
  ctx.proposedAddress = clone(SAME_STATE);
  ctx.historyAfterRequest = clone(view.addressChanges[0].history);
}

async function uiApprove(ctx, roleValue) {
  const beforeView = await fetchView(ctx);
  const beforeChange = findChange(ctx, beforeView);
  const beforeStatus = beforeChange && beforeChange.status;
  const beforeHistLen = beforeChange ? beforeChange.history.length : 0;
  await openClient(ctx);
  await setActingAs(ctx, roleValue);
  const card = changeCard(ctx);
  const btn = card.getByRole('button', { name: 'Approve address change' });
  await btn.waitFor({ state: 'visible', timeout: 15000 });
  await btn.click();
  const ok = await waitUntil(ctx, async () => {
    const v = await fetchView(ctx);
    const c = findChange(ctx, v);
    return c && (c.status !== beforeStatus || c.history.length > beforeHistLen);
  });
  ctx.assert(ok, 'approval via the UI did not change the address change');
  await ctx.page
    .locator('.notice')
    .first()
    .waitFor({ state: 'visible', timeout: 15000 })
    .catch(() => {});
}

async function effectiveAddressText(ctx) {
  await openClient(ctx);
  return (await ctx.page.locator('[data-testid="effective-address"]').innerText()).trim();
}

async function summaryStatText(ctx) {
  const stat = ctx.page.locator('.summary .stat').filter({ hasText: 'Address changes to approve' });
  await stat.first().waitFor({ state: 'visible', timeout: 15000 });
  return (await stat.first().innerText()).replace(/\s+/g, ' ').trim();
}

export default [
  {
    patterns: ['a client with a mailing address in one state'],
    run: async (ctx) => {
      ctx.clientId = CLIENT_ID;
      const view = await fetchView(ctx);
      ctx.originalAddress = clone(view.client.effectiveAddress);
    },
  },
  {
    patterns: ['an Advisor submits a valid address in a different state'],
    run: async (ctx) => {
      await uiSubmitOutOfState(ctx);
    },
  },
  {
    patterns: ['the change is waiting for approval with two tax documents flagged'],
    run: async (ctx) => {
      const view = await fetchView(ctx);
      const change = findChange(ctx, view);
      ctx.assert(change, 'no address change found');
      ctx.assert(
        change.status === 'PENDING_PRINCIPAL_APPROVAL' ||
          change.status === 'PENDING_TAX_OPERATIONS_APPROVAL',
        `change is not waiting for approval (status ${change.status})`,
      );
      ctx.assert(
        Array.isArray(change.flaggedDocuments) && change.flaggedDocuments.length === 2,
        `expected two flagged tax documents, got ${JSON.stringify(change.flaggedDocuments)}`,
      );
      await openClient(ctx);
      const card = changeCard(ctx);
      await card.waitFor({ state: 'visible', timeout: 15000 });
      const docCount = await card.locator('.doc-list li').count();
      ctx.assert(docCount === 2, `change card shows ${docCount} flagged documents, expected 2`);
    },
  },
  {
    patterns: ["the client's effective address is still the current address"],
    run: async (ctx) => {
      const view = await fetchView(ctx);
      ctx.assert(
        eq(view.client.effectiveAddress, ctx.originalAddress),
        `effective address is ${fmt(view.client.effectiveAddress)}, expected original ${fmt(ctx.originalAddress)}`,
      );
      const text = await effectiveAddressText(ctx);
      ctx.assert(
        text.includes(ctx.originalAddress.line1) && text.includes(ctx.originalAddress.state),
        `effective address on page is "${text}", expected original ${fmt(ctx.originalAddress)}`,
      );
    },
  },
  {
    patterns: [
      'a move to another state approved by a Supervising Principal',
      'a move to another state approved by a Supervising Principal and waiting for Tax Operations',
      'a move to another state approved by a Supervising Principal and waiting for its second approval',
      'a move to another state approved by a person acting as Supervising Principal',
    ],
    run: async (ctx) => {
      await createPrincipalApproved(ctx);
    },
  },
  {
    patterns: ['a Tax Operations user gives the second approval'],
    run: async (ctx) => {
      await uiApprove(ctx, 'TAX_OPERATIONS');
    },
  },
  {
    patterns: ["the proposed address becomes the client's effective address"],
    run: async (ctx) => {
      const view = await fetchView(ctx);
      const proposed = ctx.proposedAddress || OUT_OF_STATE;
      ctx.assert(
        eq(view.client.effectiveAddress, proposed),
        `effective address is ${fmt(view.client.effectiveAddress)}, expected proposed ${fmt(proposed)}`,
      );
      const text = await effectiveAddressText(ctx);
      ctx.assert(
        text.includes(proposed.line1) && text.includes(proposed.state),
        `effective address on page is "${text}", expected ${fmt(proposed)}`,
      );
    },
  },
  {
    patterns: [
      'a move to another state waiting for its first approval',
      'a move to another state waiting for approval',
    ],
    run: async (ctx) => {
      await createOutOfState(ctx);
    },
  },
  {
    patterns: ['a Supervising Principal approves the change'],
    run: async (ctx) => {
      await uiApprove(ctx, 'SUPERVISING_PRINCIPAL');
    },
  },
  {
    patterns: ['the change is still waiting for Tax Operations approval'],
    run: async (ctx) => {
      const view = await fetchView(ctx);
      const change = findChange(ctx, view);
      ctx.assert(
        change && change.status === 'PENDING_TAX_OPERATIONS_APPROVAL',
        `change status is ${change && change.status}, expected waiting for Tax Operations`,
      );
      await openClient(ctx);
      const cardText = (await changeCard(ctx).innerText()).replace(/\s+/g, ' ');
      ctx.assert(
        /Waiting for Tax Operations/.test(cardText),
        'change card does not show it is waiting for Tax Operations',
      );
    },
  },
  {
    patterns: [
      'a move to another state approved by a Supervising Principal and then by Tax Operations',
    ],
    run: async (ctx) => {
      await createFullyApproved(ctx);
      const view = await fetchView(ctx);
      const change = findChange(ctx, view);
      ctx.assert(
        change && change.status === 'EFFECTIVE',
        `change is ${change && change.status}, expected EFFECTIVE`,
      );
      ctx.prefixHistory = ctx.historyAfterPrincipal || null;
      ctx.approvals = [
        { name: 'Priya Shah', roleLabel: 'Supervising Principal' },
        { name: 'Robin Ellis', roleLabel: 'Tax Operations' },
      ];
    },
  },
  {
    patterns: ['the change history is shown'],
    run: async (ctx) => {
      await openClient(ctx);
      const card = changeCard(ctx);
      await card.waitFor({ state: 'visible', timeout: 15000 });
      const history = card.locator('section.history');
      await history.waitFor({ state: 'visible', timeout: 15000 });
    },
  },
  {
    patterns: ["each approval is shown in order with the approver's name, role and time"],
    run: async (ctx) => {
      await openClient(ctx);
      const card = changeCard(ctx);
      await card.waitFor({ state: 'visible', timeout: 15000 });
      const items = await card.locator('section.history ol li').allInnerTexts();
      const approvals = items
        .map((t) => t.replace(/\s+/g, ' ').trim())
        .filter((t) => /Approved/.test(t));
      const expected = ctx.approvals || [
        { name: 'Priya Shah', roleLabel: 'Supervising Principal' },
        { name: 'Robin Ellis', roleLabel: 'Tax Operations' },
      ];
      ctx.assert(
        approvals.length >= 2,
        `expected at least two approval entries in history, found ${approvals.length}: ${JSON.stringify(approvals)}`,
      );
      const timeRe = /\d{1,2}:\d{2}|AM|PM/;
      let prevIdx = -1;
      for (const exp of expected) {
        const idx = approvals.findIndex((t) => t.includes(exp.name));
        ctx.assert(idx !== -1, `no approval entry names ${exp.name}: ${JSON.stringify(approvals)}`);
        ctx.assert(idx > prevIdx, `approval by ${exp.name} is out of order`);
        prevIdx = idx;
        ctx.assert(
          approvals[idx].includes(exp.roleLabel),
          `approval by ${exp.name} does not show role ${exp.roleLabel}: ${approvals[idx]}`,
        );
        ctx.assert(
          timeRe.test(approvals[idx]),
          `approval by ${exp.name} does not show a time: ${approvals[idx]}`,
        );
      }
    },
  },
  {
    patterns: ['earlier history entries are unchanged'],
    run: async (ctx) => {
      const view = await fetchView(ctx);
      const change = findChange(ctx, view);
      ctx.assert(change, 'no address change found');
      const prefix = ctx.prefixHistory || ctx.historyAfterRequest;
      ctx.assert(prefix && prefix.length > 0, 'no earlier history snapshot was captured');
      ctx.assert(
        eq(change.history.slice(0, prefix.length), prefix),
        `earlier history entries changed: before ${JSON.stringify(prefix)} after ${JSON.stringify(change.history.slice(0, prefix.length))}`,
      );
    },
  },
  {
    patterns: ['a Tax Operations user tries to approve the change'],
    run: async (ctx) => {
      await approveViaApi(ctx, TAX_OPS);
    },
  },
  {
    patterns: [
      'the approval is refused with a forbidden error naming the Supervising Principal role',
    ],
    run: async (ctx) => {
      ctx.assert(
        ctx.attemptStatus === 403,
        `expected forbidden (403), got ${ctx.attemptStatus}: ${JSON.stringify(ctx.attemptBody)}`,
      );
      const err = ctx.attemptBody && ctx.attemptBody.error;
      ctx.assert(
        err && err.code === 'FORBIDDEN',
        `expected FORBIDDEN error, got ${JSON.stringify(err)}`,
      );
      ctx.assert(
        /Supervising Principal/.test(err.message || ''),
        `error does not name Supervising Principal: ${err.message}`,
      );
    },
  },
  {
    patterns: ['the change remains waiting for its first approval'],
    run: async (ctx) => {
      const view = await fetchView(ctx);
      const change = findChange(ctx, view);
      ctx.assert(
        change && change.status === 'PENDING_PRINCIPAL_APPROVAL',
        `change status is ${change && change.status}, expected waiting for first approval`,
      );
    },
  },
  {
    patterns: ['an Advisor tries to approve the change'],
    run: async (ctx) => {
      await approveViaApi(ctx, ADVISOR);
    },
  },
  {
    patterns: ['the approval is refused with a forbidden error naming the Tax Operations role'],
    run: async (ctx) => {
      ctx.assert(
        ctx.attemptStatus === 403,
        `expected forbidden (403), got ${ctx.attemptStatus}: ${JSON.stringify(ctx.attemptBody)}`,
      );
      const err = ctx.attemptBody && ctx.attemptBody.error;
      ctx.assert(
        err && err.code === 'FORBIDDEN',
        `expected FORBIDDEN error, got ${JSON.stringify(err)}`,
      );
      ctx.assert(
        /Tax Operations/.test(err.message || ''),
        `error does not name Tax Operations: ${err.message}`,
      );
    },
  },
  {
    patterns: ['the change remains waiting for its second approval'],
    run: async (ctx) => {
      const view = await fetchView(ctx);
      const change = findChange(ctx, view);
      ctx.assert(
        change && change.status === 'PENDING_TAX_OPERATIONS_APPROVAL',
        `change status is ${change && change.status}, expected waiting for second approval`,
      );
    },
  },
  {
    patterns: ['an Advisor views the change card'],
    run: async (ctx) => {
      await openClient(ctx);
      await setActingAs(ctx, 'ADVISOR');
      await changeCard(ctx).waitFor({ state: 'visible', timeout: 15000 });
    },
  },
  {
    patterns: [
      'a locked note names the Supervising Principal as the role the change is waiting for',
    ],
    run: async (ctx) => {
      const locked = changeCard(ctx).locator('.locked');
      await locked.waitFor({ state: 'visible', timeout: 15000 });
      const text = (await locked.innerText()).replace(/\s+/g, ' ');
      ctx.assert(
        /Waiting for/.test(text) && /Supervising Principal/.test(text),
        `locked note does not name Supervising Principal as the role waited for: "${text}"`,
      );
    },
  },
  {
    patterns: ['the same person tries to give the Tax Operations approval'],
    run: async (ctx) => {
      // Priya Shah gave the first approval acting as Supervising Principal;
      // she now tries the second approval in the Tax Operations role.
      await approveViaApi(ctx, { name: PRINCIPAL.name, role: 'TAX_OPERATIONS' });
    },
  },
  {
    patterns: ['the approval is refused'],
    run: async (ctx) => {
      ctx.assert(
        typeof ctx.attemptStatus === 'number' && ctx.attemptStatus >= 400,
        `approval was not refused (status ${ctx.attemptStatus}): ${JSON.stringify(ctx.attemptBody)}`,
      );
      const err = ctx.attemptBody && ctx.attemptBody.error;
      ctx.assert(
        err && err.message,
        `refusal has no error message: ${JSON.stringify(ctx.attemptBody)}`,
      );
    },
  },
  {
    patterns: ['an address change that is already effective'],
    run: async (ctx) => {
      await createFullyApproved(ctx);
      const view = await fetchView(ctx);
      const change = findChange(ctx, view);
      ctx.assert(change && change.status === 'EFFECTIVE', 'setup change is not effective');
    },
  },
  {
    patterns: ['a Supervising Principal tries to approve the change again'],
    run: async (ctx) => {
      const before = await fetchView(ctx);
      ctx.beforeChange = clone(findChange(ctx, before));
      ctx.beforeEffective = clone(before.client.effectiveAddress);
      await approveViaApi(ctx, PRINCIPAL);
    },
  },
  {
    patterns: ['the change stays as it was'],
    run: async (ctx) => {
      const view = await fetchView(ctx);
      const change = findChange(ctx, view);
      ctx.assert(
        eq(change, ctx.beforeChange),
        `change changed: before ${JSON.stringify(ctx.beforeChange)} after ${JSON.stringify(change)}`,
      );
      ctx.assert(
        eq(view.client.effectiveAddress, ctx.beforeEffective),
        'effective address changed',
      );
    },
  },
  {
    patterns: ['an Advisor submits a valid address in the same state'],
    run: async (ctx) => {
      await uiSubmitSameState(ctx);
    },
  },
  {
    patterns: ["the proposed address becomes the client's effective address at once"],
    run: async (ctx) => {
      const view = await fetchView(ctx);
      const proposed = ctx.proposedAddress || SAME_STATE;
      ctx.assert(
        eq(view.client.effectiveAddress, proposed),
        `effective address is ${fmt(view.client.effectiveAddress)}, expected proposed ${fmt(proposed)}`,
      );
      const change = findChange(ctx, view);
      ctx.assert(
        change && change.status === 'EFFECTIVE',
        `change is ${change && change.status}, expected EFFECTIVE at once`,
      );
      const text = await effectiveAddressText(ctx);
      ctx.assert(
        text.includes(proposed.line1) && text.includes(proposed.state),
        `page effective address is "${text}"`,
      );
    },
  },
  {
    patterns: ['no Supervising Principal or Tax Operations approval is needed'],
    run: async (ctx) => {
      const view = await fetchView(ctx);
      const change = findChange(ctx, view);
      ctx.assert(change, 'no address change found');
      ctx.assert(
        change.status === 'EFFECTIVE' && change.changesState === false,
        `change is ${change.status} changesState=${change.changesState}`,
      );
      ctx.assert(
        !change.history.some((e) => e.action === 'Approved'),
        'history contains an approval that should not be needed',
      );
      ctx.assert(
        !change.flaggedDocuments || change.flaggedDocuments.length === 0,
        'same-state change flagged documents',
      );
    },
  },
  {
    patterns: ['an Advisor viewing the address change form for a client'],
    run: async (ctx) => {
      ctx.clientId = CLIENT_ID;
      const view = await fetchView(ctx);
      ctx.originalAddress = clone(view.client.effectiveAddress);
      await openClient(ctx);
      await setActingAs(ctx, 'ADVISOR');
      await ctx.page
        .getByRole('button', { name: 'Submit address change' })
        .waitFor({ state: 'visible', timeout: 15000 });
    },
  },
  {
    patterns: ["the Advisor chooses a state different from the client's current state"],
    run: async (ctx) => {
      const current = ctx.originalAddress ? ctx.originalAddress.state : 'NJ';
      const different = current === 'NY' ? 'CA' : 'NY';
      ctx.proposedAddress = {
        line1: '10 Hudson Street',
        city: different === 'NY' ? 'New York' : 'Los Angeles',
        state: different,
        postalCode: different === 'NY' ? '10001' : '90001',
      };
      await fillAddressForm(ctx, ctx.proposedAddress);
      const hint = ctx.page.locator('.route-hint');
      await hint.waitFor({ state: 'visible', timeout: 15000 });
      const ok = await waitUntil(ctx, async () =>
        ((await hint.innerText()) || '').includes(different),
      );
      ctx.assert(ok, 'route hint did not update for the chosen different state');
    },
  },
  {
    patterns: [
      'the form says the change needs approval from both a Supervising Principal and Tax Operations before it takes effect',
    ],
    run: async (ctx) => {
      const form = ctx.page.locator('section[aria-label="Change mailing address"]');
      const hint = form.locator('.route-hint');
      await hint.waitFor({ state: 'visible', timeout: 15000 });
      const text = (await hint.innerText()).replace(/\s+/g, ' ');
      ctx.assert(
        /Supervising Principal/.test(text),
        `form hint does not name Supervising Principal: "${text}"`,
      );
      ctx.assert(/Tax Operations/.test(text), `form hint does not name Tax Operations: "${text}"`);
      ctx.assert(
        /before it takes effect/.test(text) || /both/.test(text),
        `form hint does not say both approvals are needed before it takes effect: "${text}"`,
      );
    },
  },
  {
    patterns: ['the change card is shown'],
    run: async (ctx) => {
      await openClient(ctx);
      await changeCard(ctx).waitFor({ state: 'visible', timeout: 15000 });
    },
  },
  {
    patterns: [
      'the steps show Supervising Principal approval first and Tax Operations approval second',
    ],
    run: async (ctx) => {
      const card = changeCard(ctx);
      await card.waitFor({ state: 'visible', timeout: 15000 });
      const labels = (await card.locator('ol.steps .step-label').allInnerTexts()).map((t) =>
        t.trim(),
      );
      const spIdx = labels.findIndex((t) => /Supervising Principal approval/.test(t));
      const taxIdx = labels.findIndex((t) => /Tax Operations approval/.test(t));
      ctx.assert(
        spIdx !== -1,
        `no Supervising Principal approval step in ${JSON.stringify(labels)}`,
      );
      ctx.assert(taxIdx !== -1, `no Tax Operations approval step in ${JSON.stringify(labels)}`);
      ctx.assert(spIdx < taxIdx, `approval steps out of order: ${JSON.stringify(labels)}`);
    },
  },
  {
    patterns: ['the step waiting for a person is marked as current and the in-effect step is last'],
    run: async (ctx) => {
      const card = changeCard(ctx);
      const steps = card.locator('ol.steps li');
      const count = await steps.count();
      ctx.assert(count > 0, 'no steps shown on change card');
      let currentText = '';
      let currentIdx = -1;
      for (let i = 0; i < count; i++) {
        const li = steps.nth(i);
        const cls = (await li.getAttribute('class')) || '';
        const ariaCurrent = await li.getAttribute('aria-current');
        if (cls.includes('is-current') || ariaCurrent === 'step') {
          currentText = ((await li.innerText()) || '').replace(/\s+/g, ' ');
          currentIdx = i;
        }
      }
      ctx.assert(currentIdx !== -1, 'no step is marked as current');
      ctx.assert(
        /approval/i.test(currentText),
        `current step is not an approval step: "${currentText}"`,
      );
      const lastText = ((await steps.nth(count - 1).innerText()) || '').replace(/\s+/g, ' ');
      ctx.assert(/In effect/.test(lastText), `last step is not the in-effect step: "${lastText}"`);
      ctx.assert(currentIdx < count - 1, 'current step is not before the in-effect step');
    },
  },
  {
    patterns: ['a same-state address change has been recorded'],
    run: async (ctx) => {
      ctx.clientId = CLIENT_ID;
      await propose(ctx, SAME_STATE);
      const view = await fetchView(ctx);
      const change = findChange(ctx, view);
      ctx.assert(
        change && change.status === 'EFFECTIVE',
        'setup same-state change is not effective',
      );
    },
  },
  {
    patterns: ['no approval step is shown'],
    run: async (ctx) => {
      await openClient(ctx);
      const card = changeCard(ctx);
      await card.waitFor({ state: 'visible', timeout: 15000 });
      const labels = (await card.locator('ol.steps .step-label').allInnerTexts()).map((t) =>
        t.trim(),
      );
      ctx.assert(labels.length > 0, 'no steps shown on change card');
      ctx.assert(
        !labels.some((t) => /approval/i.test(t)),
        `an approval step is shown: ${JSON.stringify(labels)}`,
      );
    },
  },
  {
    patterns: ['an Advisor submitting a move to another state'],
    run: async (ctx) => {
      ctx.clientId = CLIENT_ID;
      const view = await fetchView(ctx);
      ctx.originalAddress = clone(view.client.effectiveAddress);
      ctx.proposedAddress = clone(OUT_OF_STATE);
      await openClient(ctx);
      await setActingAs(ctx, 'ADVISOR');
      await fillAddressForm(ctx, OUT_OF_STATE);
    },
  },
  {
    patterns: ['the submission succeeds'],
    run: async (ctx) => {
      const before = await fetchView(ctx);
      const beforeCount = before.addressChanges.length;
      await ctx.page.getByRole('button', { name: 'Submit address change' }).click();
      const ok = await waitUntil(ctx, async () => {
        const v = await fetchView(ctx);
        return v.addressChanges.length > beforeCount;
      });
      ctx.assert(ok, 'submission did not create a change');
      const view = await fetchView(ctx);
      ctx.changeId = view.addressChanges[0].id;
      await ctx.page
        .locator('.notice')
        .first()
        .waitFor({ state: 'visible', timeout: 15000 })
        .catch(() => {});
    },
  },
  {
    patterns: [
      'the confirmation says both a Supervising Principal and Tax Operations must approve the change',
    ],
    run: async (ctx) => {
      const notice = ctx.page.locator('.notice').first();
      await notice.waitFor({ state: 'visible', timeout: 15000 });
      const text = (await notice.innerText()).replace(/\s+/g, ' ');
      ctx.assert(
        /Supervising Principal/.test(text),
        `confirmation does not name Supervising Principal: "${text}"`,
      );
      ctx.assert(
        /Tax Operations/.test(text),
        `confirmation does not name Tax Operations: "${text}"`,
      );
      ctx.assert(
        /must approve/.test(text) || /approve/.test(text),
        `confirmation does not say both must approve: "${text}"`,
      );
    },
  },
  {
    patterns: ['a move to another state waiting for its second approval'],
    run: async (ctx) => {
      // T15 then has the Supervising Principal give the first approval and
      // checks the notice that Tax Operations is still needed, so the change
      // must be waiting for that first approval here.
      await createOutOfState(ctx);
    },
  },
  {
    patterns: ['a Supervising Principal gives the first approval'],
    run: async (ctx) => {
      await uiApprove(ctx, 'SUPERVISING_PRINCIPAL');
    },
  },
  {
    patterns: ['the notice says the change still waits for Tax Operations approval'],
    run: async (ctx) => {
      const notice = ctx.page.locator('.notice').first();
      await notice.waitFor({ state: 'visible', timeout: 15000 });
      const text = (await notice.innerText()).replace(/\s+/g, ' ');
      ctx.assert(
        /Tax Operations/.test(text) && /still waits|still waiting|still needs/.test(text),
        `notice does not say it still waits for Tax Operations: "${text}"`,
      );
    },
  },
  {
    patterns: ['the current address stays in effect'],
    run: async (ctx) => {
      const view = await fetchView(ctx);
      ctx.assert(
        eq(view.client.effectiveAddress, ctx.originalAddress),
        `effective address is ${fmt(view.client.effectiveAddress)}, expected current ${fmt(ctx.originalAddress)}`,
      );
      const text = await effectiveAddressText(ctx);
      ctx.assert(
        text.includes(ctx.originalAddress.line1) && text.includes(ctx.originalAddress.state),
        `page effective address is "${text}"`,
      );
    },
  },
  {
    patterns: ['a Tax Operations user opens the client list'],
    run: async (ctx) => {
      await ctx.page.goto(ctx.baseUrl + '/clients');
      await ctx.page.locator('.summary').waitFor({ state: 'visible', timeout: 15000 });
      await setActingAs(ctx, 'TAX_OPERATIONS');
      await summaryStatText(ctx);
    },
  },
  {
    patterns: [
      'the approval summary names Tax Operations as the next approver and shows waiting for you',
    ],
    run: async (ctx) => {
      const text = await summaryStatText(ctx);
      ctx.assert(
        /Tax Operations/.test(text),
        `approval summary does not name Tax Operations: "${text}"`,
      );
      ctx.assert(
        /Waiting for you/.test(text),
        `approval summary does not show waiting for you: "${text}"`,
      );
    },
  },
  {
    patterns: ['a user opens the client list'],
    run: async (ctx) => {
      await ctx.page.goto(ctx.baseUrl + '/clients');
      await ctx.page.locator('.summary').waitFor({ state: 'visible', timeout: 15000 });
    },
  },
  {
    patterns: ['the approval summary names the Supervising Principal as the next approver'],
    run: async (ctx) => {
      const text = await summaryStatText(ctx);
      ctx.assert(
        /Supervising Principal/.test(text),
        `approval summary does not name Supervising Principal as next approver: "${text}"`,
      );
    },
  },
  {
    patterns: ['the app is open on any page'],
    run: async (ctx) => {
      await ctx.page.goto(ctx.baseUrl + '/clients');
      await ctx.page.locator('.summary').waitFor({ state: 'visible', timeout: 15000 });
    },
  },
  {
    patterns: ['the user views the Acting as picker in the top bar'],
    run: async (ctx) => {
      const picker = ctx.page.getByLabel('Acting as');
      await picker.waitFor({ state: 'visible', timeout: 15000 });
      const options = await picker.locator('option').allInnerTexts();
      ctx.pickerOptions = options.map((o) => o.trim());
    },
  },
  {
    patterns: ['Tax Operations is offered alongside Advisor, Supervising Principal and Operations'],
    run: async (ctx) => {
      let options = ctx.pickerOptions;
      if (!options || options.length === 0) {
        const picker = ctx.page.getByLabel('Acting as');
        options = (await picker.locator('option').allInnerTexts()).map((o) => o.trim());
      }
      for (const label of ['Advisor', 'Supervising Principal', 'Operations', 'Tax Operations']) {
        ctx.assert(
          options.includes(label),
          `Acting as picker does not offer ${label} (offered: ${JSON.stringify(options)})`,
        );
      }
    },
  },
  {
    patterns: ['selecting Tax Operations shows the demo user for that role in the top bar'],
    run: async (ctx) => {
      await setActingAs(ctx, 'TAX_OPERATIONS');
      const userName = ctx.page.locator('.user-chip .user-name');
      await userName.waitFor({ state: 'visible', timeout: 15000 });
      const ok = await waitUntil(
        ctx,
        async () => ((await userName.innerText().catch(() => '')) || '').trim() === 'Robin Ellis',
      );
      ctx.assert(
        ok,
        `top bar does not show the Tax Operations demo user Robin Ellis (shows "${((await userName.innerText().catch(() => '')) || '').trim()}")`,
      );
      const value = await ctx.page.getByLabel('Acting as').inputValue();
      ctx.assert(value === 'TAX_OPERATIONS', `Acting as is ${value}, expected TAX_OPERATIONS`);
    },
  },
  {
    patterns: ['a Tax Operations user submits the second approval'],
    run: async (ctx) => {
      const { status } = await approveViaApi(ctx, TAX_OPS);
      ctx.approveStatus = status;
    },
  },
  {
    patterns: ['the request is accepted for the Tax Operations role'],
    run: async (ctx) => {
      ctx.assert(
        ctx.attemptStatus >= 200 && ctx.attemptStatus < 300,
        `request was not accepted (status ${ctx.attemptStatus}): ${JSON.stringify(ctx.attemptBody)}`,
      );
      const view = await fetchView(ctx);
      const change = findChange(ctx, view);
      const approval =
        change &&
        change.history.find((e) => e.action === 'Approved' && e.role === 'TAX_OPERATIONS');
      ctx.assert(
        approval && approval.actor === 'Robin Ellis',
        `no Tax Operations approval recorded: ${JSON.stringify(change && change.history)}`,
      );
    },
  },
  {
    patterns: ['a write request with an actor role that is none of the four roles'],
    run: async (ctx) => {
      ctx.clientId = CLIENT_ID;
      const before = await fetchView(ctx);
      ctx.beforeChangeCount = before.addressChanges.length;
      ctx.beforeEffective = clone(before.client.effectiveAddress);
      ctx.invalidRequest = {
        actor: { name: 'Unknown User', role: 'SUPER_ADMIN' },
        proposedAddress: clone(OUT_OF_STATE),
      };
    },
  },
  {
    patterns: ['the request is submitted'],
    run: async (ctx) => {
      const body = ctx.invalidRequest || {
        actor: { name: 'Unknown User', role: 'SUPER_ADMIN' },
        proposedAddress: OUT_OF_STATE,
      };
      const { status, body: respBody } = await api(
        ctx,
        'POST',
        `/api/clients/${ctx.clientId || CLIENT_ID}/address-changes`,
        body,
      );
      ctx.attemptStatus = status;
      ctx.attemptBody = respBody;
    },
  },
  {
    patterns: ['the request is rejected as invalid'],
    run: async (ctx) => {
      ctx.assert(
        ctx.attemptStatus === 400,
        `expected invalid request (400), got ${ctx.attemptStatus}: ${JSON.stringify(ctx.attemptBody)}`,
      );
      const err = ctx.attemptBody && ctx.attemptBody.error;
      ctx.assert(
        err && err.code === 'VALIDATION',
        `expected VALIDATION error, got ${JSON.stringify(err)}`,
      );
    },
  },
  {
    patterns: ['nothing is saved'],
    run: async (ctx) => {
      const view = await fetchView(ctx);
      ctx.assert(
        view.addressChanges.length === ctx.beforeChangeCount,
        `address changes were saved: before ${ctx.beforeChangeCount}, after ${view.addressChanges.length}`,
      );
      ctx.assert(
        eq(view.client.effectiveAddress, ctx.beforeEffective),
        'effective address was changed by the rejected request',
      );
      ctx.assert(
        !view.addressChanges.some((c) => eq(c.proposedAddress, OUT_OF_STATE)),
        'the rejected proposed address was saved',
      );
    },
  },
];
