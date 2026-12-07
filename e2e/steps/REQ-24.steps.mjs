/* eslint-disable -- generated code */
const USERS = {
  ADVISOR: { name: 'Alex Morgan', role: 'ADVISOR' },
  SUPERVISING_PRINCIPAL: { name: 'Priya Shah', role: 'SUPERVISING_PRINCIPAL' },
  OPERATIONS: { name: 'Sam Rivera', role: 'OPERATIONS' },
  TAX_OPERATIONS: { name: 'Taylor Brooks', role: 'TAX_OPERATIONS' },
};
const CLIENT_ID = 'C-1001';
const OUT_OF_STATE = { line1: '10 Main Street', city: 'Austin', state: 'TX', postalCode: '73301' };
const SECOND_OUT_OF_STATE = {
  line1: '20 Oak Avenue',
  city: 'Princeton',
  state: 'NJ',
  postalCode: '08542',
};
const SAME_STATE = { line1: '1 State Street', city: 'Trenton', state: 'NJ', postalCode: '08608' };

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

async function getClient(ctx, clientId = CLIENT_ID) {
  const r = await api(ctx, 'GET', `/api/clients/${clientId}`);
  ctx.assert(r.ok, `Could not load client ${clientId} through the API`);
  return r.json;
}

async function latestChange(ctx, clientId = CLIENT_ID) {
  const view = await getClient(ctx, clientId);
  ctx.assert(view.addressChanges.length > 0, `Client ${clientId} has no address changes`);
  return view.addressChanges[0];
}

async function propose(ctx, proposedAddress, clientId = CLIENT_ID) {
  const r = await api(ctx, 'POST', `/api/clients/${clientId}/address-changes`, {
    actor: USERS.ADVISOR,
    proposedAddress,
  });
  ctx.assert(r.ok, `Could not propose an address change: ${r.status}`);
  return r.json.addressChanges[0];
}

async function approve(ctx, changeId) {
  const r = await api(ctx, 'POST', `/api/address-changes/${changeId}/approve`, {
    actor: USERS.SUPERVISING_PRINCIPAL,
  });
  ctx.assert(r.ok, `Could not approve the address change: ${r.status}`);
  return r.json;
}

async function openListAs(ctx, role) {
  await ctx.page.goto(ctx.baseUrl + '/clients');
  await ctx.page.evaluate((r) => window.localStorage.setItem('advisor-workstation.role', r), role);
  await ctx.page.goto(ctx.baseUrl + '/clients');
  await ctx.page.locator('.summary').waitFor();
}

function changeCard(ctx) {
  return ctx.page.getByRole('article').first();
}

function progress(ctx) {
  return changeCard(ctx).getByRole('list', { name: 'Progress' }).first();
}

function progressStep(ctx, name) {
  return progress(ctx).locator('li').filter({ hasText: name }).first();
}

async function approvalSummary(ctx) {
  const stat = ctx.page
    .locator('.summary .stat')
    .filter({ hasText: /Address changes? to approve/i })
    .first();
  await stat.waitFor();
  const text = await stat.innerText();
  const raw = (await stat.locator('.figure').innerText()).trim();
  return { stat, text, count: Number.parseInt(raw, 10) };
}

function clientRow(ctx, clientId = CLIENT_ID) {
  return ctx.page.locator('tbody tr').filter({ hasText: clientId }).first();
}

async function fillAddressAndSubmit(ctx) {
  const street = ctx.page.getByLabel('Street address');
  const city = ctx.page.getByLabel('City');
  const state = ctx.page.getByLabel('State');
  const zip = ctx.page.getByLabel('ZIP code');

  if (!(await street.inputValue()).trim()) await street.fill(SAME_STATE.line1);
  if (!(await city.inputValue()).trim()) await city.fill(SAME_STATE.city);
  if (!(await state.inputValue()).trim()) await state.selectOption(SAME_STATE.state);
  if (!(await zip.inputValue()).trim()) await zip.fill(SAME_STATE.postalCode);

  st.submittedAddress = {
    line1: await street.inputValue(),
    city: await city.inputValue(),
    state: await state.inputValue(),
    postalCode: await zip.inputValue(),
  };

  await ctx.page.getByRole('button', { name: 'Submit address change' }).click();
  await ctx.page.locator('.notice').first().waitFor();
  await changeCard(ctx).waitFor();
}

const PRINCIPAL_STEP = /Principal approval/i;
const TAX_STEP = /Tax Operations approval/i;

export default [
  {
    patterns: ['the Advisor submits the change'],
    run: async (ctx) => {
      st = {};
      await fillAddressAndSubmit(ctx);
    },
  },
  {
    patterns: ['the change is awaiting Supervising Principal approval'],
    run: async (ctx) => {
      const change = await latestChange(ctx);
      ctx.assert(
        change.status === 'PENDING_PRINCIPAL_APPROVAL',
        `Expected the change to await Supervising Principal approval, got ${change.status}`,
      );
    },
  },
  {
    patterns: ['the two affected state tax documents are flagged on the change'],
    run: async (ctx) => {
      const change = await latestChange(ctx);
      const docs = change.flaggedDocuments ?? [];
      ctx.assert(docs.length === 2, `Expected two flagged tax documents, got ${docs.length}`);
      ctx.assert(
        docs.every((doc) => typeof doc === 'string' && doc.trim().length > 0),
        'A flagged tax document has no name',
      );
      ctx.assert(new Set(docs).size === 2, 'The two flagged tax documents are not distinct');
    },
  },
  {
    patterns: ['the change shows the tax documents that may be affected'],
    run: async (ctx) => {
      const docs = changeCard(ctx).locator('.docs').first();
      await docs.waitFor();
      const text = await docs.innerText();
      ctx.assert(/tax/i.test(text), `The change does not label the tax documents: ${text}`);
      ctx.assert(
        /document|form|certification|election/i.test(text),
        `The change does not describe the affected documents: ${text}`,
      );
      const items = docs.locator('.doc-list li');
      ctx.assert((await items.count()) > 0, 'The change lists no affected tax documents');
    },
  },
  {
    patterns: ['the change shows that the current address stays in effect until approval'],
    run: async (ctx) => {
      const card = changeCard(ctx);
      await card.waitFor();
      const text = await card.innerText();
      ctx.assert(
        /current address/i.test(text) && /(stays?|remains?)[\s\S]{0,40}effect/i.test(text),
        `The change does not say the current address stays in effect: ${text}`,
      );
      ctx.assert(
        /until approval|until then|before approval|until it is approved/i.test(text),
        `The change does not say the current address stays in effect until approval: ${text}`,
      );
    },
  },
  {
    patterns: ['the earlier history entries are unchanged'],
    run: async (ctx) => {
      const change = await latestChange(ctx);
      const history = change.history;
      ctx.assert(history.length >= 4, 'The change history is too short to check earlier entries');
      ctx.assert(
        history[0].action === 'Address change requested',
        `First history entry changed: ${history[0].action}`,
      );
      ctx.assert(
        history[1].action === 'Sent for approval',
        `Second history entry changed: ${history[1].action}`,
      );
      const firstApproval = history.findIndex((event) => event.action === 'Approved');
      ctx.assert(
        firstApproval === 2,
        `Earlier entries were not preserved before the approvals (first approval at ${firstApproval})`,
      );
      const address = (a) => `${a.line1}, ${a.city}, ${a.state} ${a.postalCode}`;
      ctx.assert(
        history[0].detail.includes(address(change.previousAddress)) &&
          history[0].detail.includes(address(change.proposedAddress)),
        `The original request entry was changed: ${history[0].detail}`,
      );
      ctx.assert(history[0].at === change.requestedAt, 'The original request time was changed');
    },
  },
  {
    patterns: [
      'the approval control says Tax Operations must also approve before the new address takes effect',
    ],
    run: async (ctx) => {
      const control = changeCard(ctx).locator('.approval').first();
      await control.waitFor();
      const text = await control.innerText();
      ctx.assert(
        /Tax Operations/i.test(text),
        `The approval control does not mention Tax Operations: ${text}`,
      );
      ctx.assert(
        /also approve|must approve|also needs to approve|needs? .*approval/i.test(text),
        `The approval control does not say Tax Operations must also approve: ${text}`,
      );
      ctx.assert(
        /before|takes effect|effective/i.test(text),
        `The approval control does not say the new address takes effect after that approval: ${text}`,
      );
    },
  },
  {
    patterns: ['a note identifies the Supervising Principal as the role being awaited'],
    run: async (ctx) => {
      const card = changeCard(ctx);
      await card.waitFor();
      const note = card.locator('.approval').first();
      await note.waitFor();
      const text = await note.innerText();
      ctx.assert(
        /Supervising Principal/i.test(text),
        `The note does not name the Supervising Principal: ${text}`,
      );
      ctx.assert(
        /wait|await|needs?/i.test(text),
        `The note does not say that role is being awaited: ${text}`,
      );
    },
  },
  {
    patterns: ['the Supervising Principal approval is shown as completed'],
    run: async (ctx) => {
      const step = progressStep(ctx, PRINCIPAL_STEP);
      await step.waitFor();
      const cls = (await step.getAttribute('class')) ?? '';
      const text = await step.innerText();
      ctx.assert(
        cls.includes('is-done'),
        `Supervising Principal approval is not completed: ${text}`,
      );
      ctx.assert(
        /approved|complete|done/i.test(text),
        `Supervising Principal approval is not shown as completed: ${text}`,
      );
    },
  },
  {
    patterns: ["the Supervising Principal stage is shown as completed with the approver's name"],
    run: async (ctx) => {
      const step = progressStep(ctx, PRINCIPAL_STEP);
      await step.waitFor();
      const cls = (await step.getAttribute('class')) ?? '';
      const text = await step.innerText();
      ctx.assert(cls.includes('is-done'), `Supervising Principal stage is not completed: ${text}`);
      ctx.assert(
        text.includes(USERS.SUPERVISING_PRINCIPAL.name),
        `Supervising Principal stage does not name ${USERS.SUPERVISING_PRINCIPAL.name}: ${text}`,
      );
      ctx.assert(
        /supervising principal/i.test(text),
        `Supervising Principal stage does not name the role: ${text}`,
      );
    },
  },
  {
    patterns: ['each completed stage names its approver'],
    run: async (ctx) => {
      const expected = [
        [PRINCIPAL_STEP, USERS.SUPERVISING_PRINCIPAL.name],
        [TAX_STEP, USERS.TAX_OPERATIONS.name],
      ];
      for (const [name, approver] of expected) {
        const step = progressStep(ctx, name);
        await step.waitFor();
        const cls = (await step.getAttribute('class')) ?? '';
        const text = await step.innerText();
        ctx.assert(cls.includes('is-done'), `Completed stage is not marked done: ${text}`);
        ctx.assert(text.includes(approver), `Completed stage does not name ${approver}: ${text}`);
      }
    },
  },
  {
    patterns: [
      'a client has an out-of-state address change awaiting Supervising Principal approval',
    ],
    run: async (ctx) => {
      st = {};
      st.change = await propose(ctx, OUT_OF_STATE);
    },
  },
  {
    patterns: [
      'a client has an out-of-state address change awaiting Tax Operations approval after Supervising Principal approval',
    ],
    run: async (ctx) => {
      st = {};
      st.change = await propose(ctx, OUT_OF_STATE);
      await approve(ctx, st.change.id);
    },
  },
  {
    patterns: ['two clients have an address change waiting for Supervising Principal approval'],
    run: async (ctx) => {
      st = {};
      st.change = await propose(ctx, OUT_OF_STATE, CLIENT_ID);
      st.secondChange = await propose(ctx, SECOND_OUT_OF_STATE, 'C-1002');
    },
  },
  {
    patterns: ['a Supervising Principal opens the client list'],
    run: async (ctx) => openListAs(ctx, 'SUPERVISING_PRINCIPAL'),
  },
  {
    patterns: ['the summary counts the address changes waiting for approval'],
    run: async (ctx) => {
      const summary = await approvalSummary(ctx);
      ctx.assert(
        summary.count === 2,
        `Expected the summary to count 2 address changes, got ${summary.count}: ${summary.text}`,
      );
    },
  },
  {
    patterns: ['the summary says the changes are waiting for the acting user'],
    run: async (ctx) => {
      const summary = await approvalSummary(ctx);
      ctx.assert(
        /waiting for you|for you/i.test(summary.text),
        `The summary does not say the changes are waiting for the acting user: ${summary.text}`,
      );
    },
  },
  {
    patterns: ['an Advisor opens the client list'],
    run: async (ctx) => openListAs(ctx, 'ADVISOR'),
  },
  {
    patterns: ['the summary counts the address change waiting for approval'],
    run: async (ctx) => {
      const summary = await approvalSummary(ctx);
      ctx.assert(
        summary.count === 1,
        `Expected the summary to count 1 address change, got ${summary.count}: ${summary.text}`,
      );
    },
  },
  {
    patterns: ['the summary says the changes are waiting for the Supervising Principal'],
    run: async (ctx) => {
      const summary = await approvalSummary(ctx);
      ctx.assert(
        /Supervising Principal/i.test(summary.text),
        `The summary does not say the changes are waiting for the Supervising Principal: ${summary.text}`,
      );
    },
  },
  {
    patterns: ['a user opens the client list'],
    run: async (ctx) => openListAs(ctx, 'ADVISOR'),
  },
  {
    patterns: ["the client's row shows that the change awaits the Supervising Principal"],
    run: async (ctx) => {
      const row = clientRow(ctx);
      await row.waitFor();
      const text = await row.innerText();
      ctx.assert(
        /Supervising Principal/i.test(text),
        `The client's row does not name the Supervising Principal: ${text}`,
      );
      ctx.assert(/await/i.test(text), `The client's row does not show a waiting change: ${text}`);
    },
  },
  {
    patterns: ["the client's row marks the client as needing a person"],
    run: async (ctx) => {
      const row = clientRow(ctx);
      await row.waitFor();
      const cls = (await row.getAttribute('class')) ?? '';
      ctx.assert(
        cls.split(/\s+/).includes('needs-person'),
        `The client's row is not marked as needing a person: ${cls}`,
      );
    },
  },
  {
    patterns: ["the client's row shows that the change awaits Tax Operations"],
    run: async (ctx) => {
      const row = clientRow(ctx);
      await row.waitFor();
      const text = await row.innerText();
      ctx.assert(
        /Tax Operations/i.test(text),
        `The client's row does not name Tax Operations: ${text}`,
      );
      ctx.assert(/await/i.test(text), `The client's row does not show a waiting change: ${text}`);
    },
  },
  {
    patterns: ["the Advisor chooses the same state as the client's current state"],
    run: async (ctx) => {
      const view = await getClient(ctx);
      st.currentState = view.client.effectiveAddress.state;
      await ctx.page.getByLabel('State').selectOption(st.currentState);
    },
  },
  {
    patterns: ['the change is effective immediately'],
    run: async (ctx) => {
      const change = await latestChange(ctx);
      ctx.assert(
        change.status === 'EFFECTIVE',
        `Expected the change to be effective, got ${change.status}`,
      );
    },
  },
  {
    patterns: ["the client's effective address is the new address"],
    run: async (ctx) => {
      const view = await getClient(ctx);
      const change = view.addressChanges[0];
      ctx.assert(change, 'No address change was recorded');
      const effective = view.client.effectiveAddress;
      ctx.assert(
        effective.line1 === change.proposedAddress.line1 &&
          effective.city === change.proposedAddress.city &&
          effective.state === change.proposedAddress.state &&
          effective.postalCode === change.proposedAddress.postalCode,
        `Effective address ${JSON.stringify(effective)} is not the new address ${JSON.stringify(change.proposedAddress)}`,
      );
      const shown = await ctx.page.getByTestId('effective-address').innerText();
      ctx.assert(
        shown.includes(effective.line1) && shown.includes(effective.city),
        `The page shows the old effective address: ${shown}`,
      );
    },
  },
  {
    patterns: ['the change has no approval step'],
    run: async (ctx) => {
      const change = await latestChange(ctx);
      ctx.assert(change.status === 'EFFECTIVE', `The change is not effective: ${change.status}`);
      const approvals = change.history.filter((event) => event.action === 'Approved');
      ctx.assert(approvals.length === 0, 'The change has an approval entry in its history');
      const text = await progress(ctx).innerText();
      ctx.assert(
        !PRINCIPAL_STEP.test(text) && !TAX_STEP.test(text),
        `The change has an approval step: ${text}`,
      );
    },
  },
  {
    patterns: ['a client has a same-state address change that is effective'],
    run: async (ctx) => {
      st = {};
      st.change = await propose(ctx, SAME_STATE);
      ctx.assert(st.change.status === 'EFFECTIVE', 'Setup same-state change is not effective');
    },
  },
  {
    patterns: ['the change card shows no approval step'],
    run: async (ctx) => {
      const card = changeCard(ctx);
      await card.waitFor();
      const text = await progress(ctx).innerText();
      ctx.assert(
        !PRINCIPAL_STEP.test(text) && !TAX_STEP.test(text),
        `The change card shows an approval step: ${text}`,
      );
    },
  },
  {
    patterns: ['the change card shows that no approval was needed'],
    run: async (ctx) => {
      const card = changeCard(ctx);
      await card.waitFor();
      const text = await card.innerText();
      ctx.assert(
        /no approval (?:was )?needed/i.test(text),
        `The change card does not say that no approval was needed: ${text}`,
      );
    },
  },
];
