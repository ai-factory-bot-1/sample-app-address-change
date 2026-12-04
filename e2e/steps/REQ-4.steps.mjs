/* eslint-disable -- generated code */

const ROLE_LABELS = {
  ADVISOR: 'Advisor',
  SUPERVISING_PRINCIPAL: 'Supervising Principal',
  OPERATIONS: 'Operations',
  TAX_OPERATIONS: 'Tax Operations',
};

const ADVISOR = { name: 'Alex Morgan', role: 'ADVISOR' };
const PRINCIPAL = { name: 'Priya Shah', role: 'SUPERVISING_PRINCIPAL' };
const TAX_OPERATIONS = { name: 'Taylor Brooks', role: 'TAX_OPERATIONS' };

const NJ_STATE = 'NJ';
const PROPOSED_ADDRESS = {
  line1: '200 Park Avenue',
  city: 'New York',
  state: 'NY',
  postalCode: '10166',
};

function baseUrl(ctx) {
  return String(ctx.baseUrl).replace(/\/+$/, '');
}

function apiUrl(ctx, path) {
  return `${baseUrl(ctx)}${path}`;
}

function isOk(response) {
  const status = response.status();
  return status >= 200 && status < 300;
}

async function readJson(response) {
  try {
    return await response.json();
  } catch {
    return undefined;
  }
}

async function getJson(ctx, path) {
  const response = await ctx.page.request.get(apiUrl(ctx, path));
  if (!isOk(response)) {
    const body = await response.text().catch(() => '');
    throw new Error(`GET ${path} failed (${response.status()}): ${body}`);
  }
  return response.json();
}

async function postJson(ctx, path, data) {
  const response = await ctx.page.request.post(apiUrl(ctx, path), { data });
  return { response, body: await readJson(response) };
}

function formatAddress(address) {
  return `${address.line1}, ${address.city}, ${address.state} ${address.postalCode}`;
}

function sameAddress(a, b) {
  if (!a || !b) return false;
  return ['line1', 'city', 'state', 'postalCode'].every(
    (key) =>
      String(a[key] ?? '')
        .trim()
        .toUpperCase() ===
      String(b[key] ?? '')
        .trim()
        .toUpperCase(),
  );
}

async function ensureClient(ctx) {
  if (ctx.clientId && ctx.originalAddress) return;
  const body = await getJson(ctx, '/api/clients');
  const clients = Array.isArray(body.clients) ? body.clients : [];
  const client =
    clients.find((candidate) => candidate.effectiveAddress?.state === NJ_STATE) ?? clients[0];
  if (!client) throw new Error('The seed data has no clients to use for the address change.');
  ctx.clientId = client.id;
  ctx.originalAddress = client.effectiveAddress;
  ctx.originalAddressText = formatAddress(client.effectiveAddress);
}

async function createPendingPrincipal(ctx) {
  await ensureClient(ctx);
  const { response, body } = await postJson(
    ctx,
    `/api/clients/${encodeURIComponent(ctx.clientId)}/address-changes`,
    { actor: ADVISOR, proposedAddress: PROPOSED_ADDRESS },
  );
  if (!isOk(response)) {
    throw new Error(
      `Could not create the pending address change (${response.status()}): ${JSON.stringify(body)}`,
    );
  }
  const change = body?.addressChanges?.[0];
  if (!change) throw new Error('The API did not return the created address change.');
  ctx.changeId = change.id;
  ctx.change = change;
  ctx.proposedAddress = change.proposedAddress ?? PROPOSED_ADDRESS;
  ctx.principalApproval = null;
  ctx.taxApproval = null;
  ctx.lastApprovalActor = null;
  ctx.approvalResponse = null;
  ctx.approvalBody = null;
}

async function ensurePendingChange(ctx) {
  if (ctx.changeId && ctx.clientId) return;
  const list = await getJson(ctx, '/api/clients');
  const clients = Array.isArray(list.clients) ? list.clients : [];
  const summary = clients.find((client) => client.pendingChangeStatus);
  if (!summary) throw new Error('No address change is waiting for approval.');
  ctx.clientId = summary.id;
  const view = await getJson(ctx, `/api/clients/${encodeURIComponent(summary.id)}`);
  const change = (view.addressChanges ?? []).find((candidate) => candidate.status !== 'EFFECTIVE');
  if (!change) throw new Error('No address change is waiting for approval.');
  ctx.changeId = change.id;
  ctx.change = change;
  ctx.originalAddress = view.client.effectiveAddress;
  ctx.originalAddressText = formatAddress(view.client.effectiveAddress);
  ctx.proposedAddress = change.proposedAddress;
  ctx.principalApproval =
    [...(change.history ?? [])].find(
      (event) => event.action === 'Approved' && event.role === PRINCIPAL.role,
    ) ?? null;
  ctx.taxApproval =
    [...(change.history ?? [])].find(
      (event) => event.action === 'Approved' && event.role === TAX_OPERATIONS.role,
    ) ?? null;
}

async function approveViaApi(ctx, actor) {
  if (!ctx.changeId) throw new Error('No address change has been set up.');
  const { response, body } = await postJson(
    ctx,
    `/api/address-changes/${encodeURIComponent(ctx.changeId)}/approve`,
    { actor },
  );
  if (!isOk(response)) {
    throw new Error(
      `Could not approve address change ${ctx.changeId} (${response.status()}): ${JSON.stringify(body)}`,
    );
  }
  const change = (body?.addressChanges ?? []).find((candidate) => candidate.id === ctx.changeId);
  if (!change) throw new Error('The API did not return the approved address change.');
  ctx.change = change;
  const approval = [...(change.history ?? [])]
    .reverse()
    .find((event) => event.action === 'Approved' && event.role === actor.role);
  if (actor.role === PRINCIPAL.role && approval) ctx.principalApproval = approval;
  if (actor.role === TAX_OPERATIONS.role && approval) ctx.taxApproval = approval;
  return change;
}

async function createPendingTax(ctx) {
  await createPendingPrincipal(ctx);
  await approveViaApi(ctx, PRINCIPAL);
}

async function createEffectiveChange(ctx) {
  await createPendingTax(ctx);
  await approveViaApi(ctx, TAX_OPERATIONS);
}

async function sendApproval(ctx, actor) {
  await ensurePendingChange(ctx);
  if (!ctx.changeId) throw new Error('No address change has been set up.');
  const { response, body } = await postJson(
    ctx,
    `/api/address-changes/${encodeURIComponent(ctx.changeId)}/approve`,
    { actor },
  );
  ctx.approvalResponse = response;
  ctx.approvalBody = body;
  ctx.approvalActor = actor;
  ctx.approvalRefused = !isOk(response);
  ctx.approvalStatus = response.status();
  ctx.approvalCode = body?.error?.code;
}

function appIsOpen(ctx) {
  const current = ctx.page.url();
  return Boolean(current && current !== 'about:blank' && current.startsWith(baseUrl(ctx)));
}

async function ensureAppOpen(ctx) {
  if (!appIsOpen(ctx)) await ctx.page.goto(apiUrl(ctx, '/clients'));
  await ctx.page.getByLabel('Acting as').waitFor();
}

async function setRole(ctx, label) {
  await ensureAppOpen(ctx);
  await ctx.page.getByLabel('Acting as').selectOption({ label });
}

async function openClient(ctx) {
  await ensureClient(ctx);
  await ctx.page.goto(apiUrl(ctx, `/clients/${encodeURIComponent(ctx.clientId)}`));
  await ctx.page.getByTestId('effective-address').waitFor();
  await changeCard(ctx).waitFor();
}

function changeCard(ctx) {
  if (ctx.changeId) {
    return ctx.page.getByRole('article', { name: `Address change ${ctx.changeId}` });
  }
  return ctx.page.locator('article[aria-label^="Address change "]').first();
}

async function clickApprove(ctx, actor) {
  await openClient(ctx);
  const card = changeCard(ctx);
  const button = card.getByRole('button', { name: 'Approve address change' });
  await button.waitFor();
  ctx.lastApprovalActor = actor;
  await button.click();
  await button.waitFor({ state: 'detached' });
}

async function stepByLabel(ctx, label) {
  const items = changeCard(ctx).locator('ol[aria-label="Progress"] > li');
  const count = await items.count();
  for (let index = 0; index < count; index += 1) {
    const item = items.nth(index);
    const text = (await item.locator('.step-label').innerText()).trim();
    if (text === label) return item;
  }
  throw new Error(`The change card has no "${label}" progress step.`);
}

async function stepState(item) {
  const current = await item.getAttribute('aria-current');
  const className = (await item.getAttribute('class')) ?? '';
  if (current === 'step' || /\bis-current\b/.test(className)) return 'current';
  if (/\bis-done\b/.test(className)) return 'done';
  if (/\bis-upcoming\b/.test(className)) return 'upcoming';
  return 'unknown';
}

async function assertStepState(ctx, label, expected) {
  const item = await stepByLabel(ctx, label);
  const state = await stepState(item);
  ctx.assert(
    state === expected,
    `Expected the "${label}" step to be marked ${expected}, but it was ${state}.`,
  );
}

async function findApproval(ctx, actorName, roleLabel) {
  const items = changeCard(ctx).locator('section[aria-label="History"] ol.timeline > li');
  const count = await items.count();
  for (let index = 0; index < count; index += 1) {
    const item = items.nth(index);
    const action = (await item.locator('.timeline-hd b').innerText()).trim();
    if (action !== 'Approved') continue;
    const text = await item.innerText();
    if (!text.includes(actorName) || !text.includes(roleLabel)) continue;
    const timeText = (await item.locator('time').count())
      ? (await item.locator('time').innerText()).trim()
      : '';
    return { item, index, text, timeText };
  }
  return undefined;
}

async function assertApprovalRecorded(ctx, actorName, roleLabel) {
  const found = await findApproval(ctx, actorName, roleLabel);
  ctx.assert(
    Boolean(found),
    `The change history does not show an approval by ${actorName} (${roleLabel}).`,
  );
  if (!found) return undefined;
  ctx.assert(
    found.timeText.length > 0,
    `The ${roleLabel} approval in the change history has no time.`,
  );
  return found;
}

async function changeShownAsInEffect(ctx) {
  const card = changeCard(ctx);
  const badges = await card.locator('.badge').allInnerTexts();
  const badgeSaysEffective = badges.some((text) => /effective|in effect/i.test(text));
  const effectStep = await stepByLabel(ctx, 'In effect');
  const effectState = await stepState(effectStep);
  return badgeSaysEffective || effectState === 'done';
}

async function currentView(ctx) {
  await ensurePendingChange(ctx);
  const body = await getJson(ctx, `/api/clients/${encodeURIComponent(ctx.clientId)}`);
  return {
    body,
    change: (body?.addressChanges ?? []).find((candidate) => candidate.id === ctx.changeId),
  };
}

async function summaryNote(ctx) {
  const summary = ctx.page.locator('dl.summary');
  await summary.waitFor();
  const stat = summary.locator('.stat').filter({ hasText: 'Address changes to approve' }).first();
  await stat.waitFor();
  return (await stat.locator('.stat-note').innerText()).trim();
}

const steps = [
  {
    patterns: [
      'a client with a mailing address in New Jersey and a proposed address in New York waiting for Supervising Principal approval',
    ],
    run: async (ctx) => {
      await createPendingPrincipal(ctx);
    },
  },
  {
    patterns: ["a client's move to another state is waiting for Supervising Principal approval"],
    run: async (ctx) => {
      await createPendingPrincipal(ctx);
    },
  },
  {
    patterns: [
      "a client's move to another state that the Supervising Principal has approved and that is waiting for Tax Operations",
      "a client's move to another state that a Supervising Principal approved and that is waiting for Tax Operations",
    ],
    run: async (ctx) => {
      await createPendingTax(ctx);
    },
  },
  {
    patterns: [
      "a client's move to another state that the Supervising Principal approved and then Tax Operations approved",
    ],
    run: async (ctx) => {
      await createEffectiveChange(ctx);
    },
  },
  {
    patterns: ['the user is acting as Supervising Principal'],
    run: async (ctx) => {
      await setRole(ctx, ROLE_LABELS.SUPERVISING_PRINCIPAL);
    },
  },
  {
    patterns: ['the user is acting as Tax Operations'],
    run: async (ctx) => {
      await setRole(ctx, ROLE_LABELS.TAX_OPERATIONS);
    },
  },
  {
    patterns: ['the user is acting as Advisor'],
    run: async (ctx) => {
      await setRole(ctx, ROLE_LABELS.ADVISOR);
    },
  },
  {
    patterns: ['the app is open on any page'],
    run: async (ctx) => {
      await ensureAppOpen(ctx);
    },
  },
  {
    patterns: ['the user opens the client page'],
    run: async (ctx) => {
      await openClient(ctx);
    },
  },
  {
    patterns: ['the user acting as Tax Operations opens the client page'],
    run: async (ctx) => {
      await setRole(ctx, ROLE_LABELS.TAX_OPERATIONS);
      await openClient(ctx);
    },
  },
  {
    patterns: ['the user acting as Supervising Principal opens the client page'],
    run: async (ctx) => {
      await setRole(ctx, ROLE_LABELS.SUPERVISING_PRINCIPAL);
      await openClient(ctx);
    },
  },
  {
    patterns: ['an Advisor opens the client list'],
    run: async (ctx) => {
      await setRole(ctx, ROLE_LABELS.ADVISOR);
      await ctx.page.goto(apiUrl(ctx, '/clients'));
      await ctx.page.getByRole('heading', { name: 'Clients' }).waitFor();
      await ctx.page.locator('dl.summary').waitFor();
    },
  },
  {
    patterns: ['the Supervising Principal approves the address change'],
    run: async (ctx) => {
      await clickApprove(ctx, PRINCIPAL);
    },
  },
  {
    patterns: ['the Tax Operations user approves the address change'],
    run: async (ctx) => {
      await clickApprove(ctx, TAX_OPERATIONS);
    },
  },
  {
    patterns: [
      'an approval is sent from the same person who gave the Supervising Principal approval, acting as Tax Operations',
    ],
    run: async (ctx) => {
      const samePerson = ctx.principalApproval?.actor ?? PRINCIPAL.name;
      await sendApproval(ctx, { name: samePerson, role: TAX_OPERATIONS.role });
    },
  },
  {
    patterns: ['an approval is sent from a Tax Operations user'],
    run: async (ctx) => {
      await sendApproval(ctx, TAX_OPERATIONS);
    },
  },
  {
    patterns: ['the user opens the acting-as picker in the top bar'],
    run: async (ctx) => {
      await ensureAppOpen(ctx);
      await ctx.page.getByLabel('Acting as').click();
    },
  },
  {
    patterns: ['the user selects Tax Operations in the acting-as picker'],
    run: async (ctx) => {
      await setRole(ctx, ROLE_LABELS.TAX_OPERATIONS);
    },
  },
  {
    patterns: ['the approval is recorded in the change history'],
    run: async (ctx) => {
      const actor = ctx.lastApprovalActor ?? ctx.approvalActor;
      ctx.assert(Boolean(actor), 'No approval was sent in this scenario.');
      if (!actor) return;
      await assertApprovalRecorded(ctx, actor.name, ROLE_LABELS[actor.role]);
    },
  },
  {
    patterns: ['the change is now waiting for Tax Operations'],
    run: async (ctx) => {
      await assertStepState(ctx, 'Tax Operations approval', 'current');
    },
  },
  {
    patterns: ["the client's mailing address is still the New Jersey address"],
    run: async (ctx) => {
      const text = (await ctx.page.getByTestId('effective-address').innerText()).trim();
      ctx.assert(
        text.includes(`${NJ_STATE} `) || text.endsWith(NJ_STATE),
        `The effective mailing address is not the New Jersey address: ${text}`,
      );
    },
  },
  {
    patterns: ["the proposed address becomes the client's mailing address"],
    run: async (ctx) => {
      const text = (await ctx.page.getByTestId('effective-address').innerText())
        .replace(/\s+/g, ' ')
        .trim();
      const expected = formatAddress(ctx.proposedAddress ?? PROPOSED_ADDRESS);
      ctx.assert(
        text === expected,
        `Expected the effective mailing address to be "${expected}", but it was "${text}".`,
      );
    },
  },
  {
    patterns: ['the change is shown as in effect'],
    run: async (ctx) => {
      ctx.assert(await changeShownAsInEffect(ctx), 'The change is not shown as in effect.');
    },
  },
  {
    patterns: ['the approval is refused'],
    run: async (ctx) => {
      const refused =
        ctx.approvalRefused ?? (ctx.approvalResponse ? !isOk(ctx.approvalResponse) : undefined);
      const status = ctx.approvalStatus ?? ctx.approvalResponse?.status();
      const code = ctx.approvalCode ?? ctx.approvalBody?.error?.code;
      ctx.assert(refused !== undefined, 'No approval response was received.');
      ctx.assert(
        refused === true && (status === 403 || code === 'FORBIDDEN'),
        `Expected the approval to be refused, but the API returned ${status ?? 'no status'} ${code ?? ''}.`,
      );
    },
  },
  {
    patterns: ['the change still waits for Tax Operations'],
    run: async (ctx) => {
      const { change } = await currentView(ctx);
      ctx.assert(
        change?.status === 'PENDING_TAX_OPERATIONS_APPROVAL',
        `Expected the change to still wait for Tax Operations, but its status is ${change?.status}.`,
      );
    },
  },
  {
    patterns: ["the client's mailing address has not changed"],
    run: async (ctx) => {
      const { body } = await currentView(ctx);
      ctx.assert(
        sameAddress(body?.client?.effectiveAddress, ctx.originalAddress),
        `The client's mailing address changed to ${formatAddress(body?.client?.effectiveAddress ?? {})}.`,
      );
    },
  },
  {
    patterns: [
      "the change history shows the Supervising Principal's approval with their name, role and time",
    ],
    run: async (ctx) => {
      const name = ctx.principalApproval?.actor ?? PRINCIPAL.name;
      await assertApprovalRecorded(ctx, name, ROLE_LABELS.SUPERVISING_PRINCIPAL);
    },
  },
  {
    patterns: [
      'the change history shows the Tax Operations approval after it with their name, role and time',
    ],
    run: async (ctx) => {
      const principal = await findApproval(
        ctx,
        ctx.principalApproval?.actor ?? PRINCIPAL.name,
        ROLE_LABELS.SUPERVISING_PRINCIPAL,
      );
      const taxName = ctx.taxApproval?.actor ?? TAX_OPERATIONS.name;
      const tax = await assertApprovalRecorded(ctx, taxName, ROLE_LABELS.TAX_OPERATIONS);
      ctx.assert(
        Boolean(principal),
        'The change history does not show the Supervising Principal approval.',
      );
      if (!principal || !tax) return;
      ctx.assert(
        tax.index > principal.index,
        'The Tax Operations approval is not shown after the Supervising Principal approval.',
      );
    },
  },
  {
    patterns: ['the approval card shows no approve button'],
    run: async (ctx) => {
      const count = await changeCard(ctx)
        .getByRole('button', { name: 'Approve address change' })
        .count();
      ctx.assert(count === 0, 'The approval card still shows an approve button.');
    },
  },
  {
    patterns: ['a locked note names the Supervising Principal as the role that must approve'],
    run: async (ctx) => {
      const note = changeCard(ctx).locator('.approval .locked').first();
      const count = await changeCard(ctx).locator('.approval .locked').count();
      ctx.assert(count > 0, 'The approval card has no locked note.');
      if (count === 0) return;
      const text = (await note.innerText()).toLowerCase();
      ctx.assert(
        text.includes(ROLE_LABELS.SUPERVISING_PRINCIPAL.toLowerCase()) && /approv/.test(text),
        `The locked note does not name the Supervising Principal as the approver: ${text}`,
      );
    },
  },
  {
    patterns: ['a locked note names Tax Operations as the role that must approve'],
    run: async (ctx) => {
      const note = changeCard(ctx).locator('.approval .locked').first();
      const count = await changeCard(ctx).locator('.approval .locked').count();
      ctx.assert(count > 0, 'The approval card has no locked note.');
      if (count === 0) return;
      const text = (await note.innerText()).toLowerCase();
      ctx.assert(
        text.includes(ROLE_LABELS.TAX_OPERATIONS.toLowerCase()) && /approv/.test(text),
        `The locked note does not name Tax Operations as the approver: ${text}`,
      );
    },
  },
  {
    patterns: ['the change still waits for the Supervising Principal'],
    run: async (ctx) => {
      const { change } = await currentView(ctx);
      ctx.assert(
        change?.status === 'PENDING_PRINCIPAL_APPROVAL',
        `Expected the change to still wait for the Supervising Principal, but its status is ${change?.status}.`,
      );
    },
  },
  {
    patterns: ['the change card shows a Supervising Principal approval step marked current'],
    run: async (ctx) => {
      await assertStepState(ctx, 'Supervising Principal approval', 'current');
    },
  },
  {
    patterns: ['the change card shows a Tax Operations approval step marked upcoming'],
    run: async (ctx) => {
      await assertStepState(ctx, 'Tax Operations approval', 'upcoming');
    },
  },
  {
    patterns: ['the change is not shown as in effect'],
    run: async (ctx) => {
      ctx.assert(
        !(await changeShownAsInEffect(ctx)),
        'The change is shown as in effect before all approvals are complete.',
      );
    },
  },
  {
    patterns: ['the Supervising Principal approval step is shown as done'],
    run: async (ctx) => {
      await assertStepState(ctx, 'Supervising Principal approval', 'done');
    },
  },
  {
    patterns: ['the Tax Operations approval step is marked current'],
    run: async (ctx) => {
      await assertStepState(ctx, 'Tax Operations approval', 'current');
    },
  },
  {
    patterns: ['the Tax Operations approval step is shown as done'],
    run: async (ctx) => {
      await assertStepState(ctx, 'Tax Operations approval', 'done');
    },
  },
  {
    patterns: ['Tax Operations is one of the roles offered'],
    run: async (ctx) => {
      const options = await ctx.page.getByLabel('Acting as').locator('option').allTextContents();
      ctx.assert(
        options.some((option) => option.trim() === ROLE_LABELS.TAX_OPERATIONS),
        `Tax Operations is not offered in the acting-as picker: ${options.join(', ')}`,
      );
    },
  },
  {
    patterns: ["the top bar shows the Tax Operations user's name and initials"],
    run: async (ctx) => {
      const chip = ctx.page.locator('.topbar .user-chip');
      const name = (await chip.locator('.user-name').innerText()).trim();
      const initials = (await chip.locator('.avatar').innerText()).trim();
      ctx.assert(
        name.includes(TAX_OPERATIONS.name),
        `The top bar shows "${name}" instead of ${TAX_OPERATIONS.name}.`,
      );
      ctx.assert(initials === 'TB', `The top bar shows initials "${initials}" instead of TB.`);
    },
  },
  {
    patterns: ['the summary notes that the waiting address changes still need Tax Operations'],
    run: async (ctx) => {
      const note = await summaryNote(ctx);
      ctx.assert(
        /tax operations/i.test(note),
        `The client list summary does not say the waiting changes need Tax Operations: ${note}`,
      );
    },
  },
  {
    patterns: [
      'the summary notes that the waiting address changes still need the Supervising Principal',
    ],
    run: async (ctx) => {
      const note = await summaryNote(ctx);
      ctx.assert(
        /supervising principal/i.test(note),
        `The client list summary does not say the waiting changes need the Supervising Principal: ${note}`,
      );
    },
  },
];

// The runner may use a fresh context object for each step. Keep the values a scenario
// set up on the page object so later steps can see which client and change they refer to.
const STATE_KEYS = [
  'clientId',
  'originalAddress',
  'originalAddressText',
  'changeId',
  'change',
  'proposedAddress',
  'principalApproval',
  'taxApproval',
  'lastApprovalActor',
  'approvalResponse',
  'approvalBody',
  'approvalActor',
  'approvalRefused',
  'approvalStatus',
  'approvalCode',
];

const sharedState = {};

function pageState(ctx) {
  if (!ctx.page.__req4State) ctx.page.__req4State = {};
  return ctx.page.__req4State;
}

export default steps.map((step) => ({
  ...step,
  run: async (ctx, ...args) => {
    const saved = pageState(ctx);
    for (const key of STATE_KEYS) {
      const value = saved[key] !== undefined ? saved[key] : sharedState[key];
      if (ctx[key] === undefined && value !== undefined) ctx[key] = value;
    }
    try {
      return await step.run(ctx, ...args);
    } finally {
      for (const key of STATE_KEYS) {
        if (ctx[key] !== undefined) {
          saved[key] = ctx[key];
          sharedState[key] = ctx[key];
        }
      }
    }
  },
}));
