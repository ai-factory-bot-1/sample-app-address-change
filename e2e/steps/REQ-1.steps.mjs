/* eslint-disable -- generated code */

const CLIENT_ID = 'C-1001';
const CLIENT_NAME = 'Jordan Lee';

const NJ_ADDRESS = {
  line1: '41 Nassau Street',
  city: 'Princeton',
  state: 'NJ',
  postalCode: '08542',
};

const PROPOSED_ADDRESS = {
  line1: '88 Broadway',
  city: 'New York',
  state: 'NY',
  postalCode: '10007',
};

const ACTORS = {
  ADVISOR: { name: 'Alex Morgan', role: 'ADVISOR' },
  SUPERVISING_PRINCIPAL: { name: 'Priya Shah', role: 'SUPERVISING_PRINCIPAL' },
  OPERATIONS: { name: 'Sam Rivera', role: 'OPERATIONS' },
  TAX_OPERATIONS: { name: 'Taylor Brooks', role: 'TAX_OPERATIONS' },
};

const ROLE_LABELS = {
  ADVISOR: 'Advisor',
  SUPERVISING_PRINCIPAL: 'Supervising Principal',
  OPERATIONS: 'Operations',
  TAX_OPERATIONS: 'Tax Operations',
};

const DUAL_PERSON = { name: 'Casey Dual' };

// The runner may reuse one context object for all steps of a scenario. Keep a small amount
// of per-scenario state there, with a last-used fallback for runners that create a new context
// for each step.
const stateByContext = new WeakMap();
let lastState = {};

function scenarioState(ctx) {
  let state;
  if (ctx && typeof ctx === 'object') state = stateByContext.get(ctx);
  if (!state && ctx?.page && typeof ctx.page === 'object') {
    state = stateByContext.get(ctx.page);
  }
  if (!state) state = lastState;
  if (ctx && typeof ctx === 'object') stateByContext.set(ctx, state);
  if (ctx?.page && typeof ctx.page === 'object') stateByContext.set(ctx.page, state);
  lastState = state;
  return state;
}

function beginScenario(ctx) {
  const state = {};
  if (ctx && typeof ctx === 'object') stateByContext.set(ctx, state);
  if (ctx?.page && typeof ctx.page === 'object') stateByContext.set(ctx.page, state);
  lastState = state;
  return state;
}

function baseUrl(ctx) {
  return String(ctx.baseUrl).replace(/\/+$/, '');
}

async function request(ctx, method, path, data) {
  const url = `${baseUrl(ctx)}${path}`;
  const response =
    method === 'GET' ? await ctx.page.request.get(url) : await ctx.page.request.post(url, { data });
  const body = await response.json().catch(() => null);
  return { ok: response.ok(), status: response.status(), body };
}

async function getClientView(ctx) {
  const result = await request(ctx, 'GET', `/api/clients/${CLIENT_ID}`);
  ctx.assert(result.ok, `Could not read client ${CLIENT_ID} from the API (${result.status}).`);
  return result.body;
}

function findChange(view, state) {
  return (
    (state.changeId && view.addressChanges.find((change) => change.id === state.changeId)) ||
    view.addressChanges.find((change) => change.status !== 'EFFECTIVE') ||
    view.addressChanges[0]
  );
}

async function latestChange(ctx) {
  const view = await getClientView(ctx);
  return { view, change: findChange(view, scenarioState(ctx)) };
}

async function ensurePendingChange(ctx) {
  const state = scenarioState(ctx);
  let view = await getClientView(ctx);
  let change = view.addressChanges.find((entry) => entry.status !== 'EFFECTIVE');

  if (!change) {
    ctx.assert(
      view.client.effectiveAddress.state === 'NJ',
      `Expected ${CLIENT_NAME} to start with a New Jersey address, but it is ${view.client.effectiveAddress.state}.`,
    );
    const result = await request(ctx, 'POST', `/api/clients/${CLIENT_ID}/address-changes`, {
      actor: ACTORS.ADVISOR,
      proposedAddress: PROPOSED_ADDRESS,
    });
    ctx.assert(
      result.ok,
      `Could not create an out-of-state address change for ${CLIENT_NAME} (${result.status}): ${JSON.stringify(result.body)}`,
    );
    view = result.body;
    change = view.addressChanges.find((entry) => entry.status !== 'EFFECTIVE');
  }

  ctx.assert(Boolean(change), `No address change was found for ${CLIENT_NAME}.`);
  if (state.changeId !== change.id) {
    state.changeId = change.id;
    state.initialHistory = change.history.map((event) => ({ ...event }));
  }
  state.clientId = CLIENT_ID;
  state.proposedAddress = change.proposedAddress;
  return { view, change };
}

async function approveWithApi(ctx, actor) {
  const { change } = await latestChange(ctx);
  ctx.assert(change, 'There is no address change to approve.');
  const result = await request(ctx, 'POST', `/api/address-changes/${change.id}/approve`, { actor });
  ctx.assert(
    result.ok,
    `The approval by ${actor.name} (${ROLE_LABELS[actor.role]}) was expected to succeed but failed (${result.status}): ${JSON.stringify(result.body)}`,
  );
  const state = scenarioState(ctx);
  state.changeId = change.id;
  return result.body.addressChanges.find((entry) => entry.id === change.id);
}

async function ensurePrincipalApproved(ctx) {
  let { change } = await ensurePendingChange(ctx);
  if (change.status === 'PENDING_PRINCIPAL_APPROVAL') {
    change = await approveWithApi(ctx, ACTORS.SUPERVISING_PRINCIPAL);
  }
  return change;
}

async function ensureFullyApproved(ctx) {
  let change = await ensurePrincipalApproved(ctx);
  if (change.status === 'PENDING_TAX_OPERATIONS_APPROVAL') {
    change = await approveWithApi(ctx, ACTORS.TAX_OPERATIONS);
  }
  return change;
}

async function openApp(ctx) {
  const page = ctx.page;
  if (!page.url().startsWith(baseUrl(ctx))) {
    await page.goto(`${baseUrl(ctx)}/clients`);
  }
  await page.getByLabel('Acting as').waitFor();
}

async function setRole(ctx, role) {
  await openApp(ctx);
  await ctx.page.getByLabel('Acting as').selectOption(role);
}

async function openClient(ctx, role) {
  if (role) await setRole(ctx, role);
  else await openApp(ctx);
  await ctx.page.goto(`${baseUrl(ctx)}/clients/${CLIENT_ID}`);
  await ctx.page.getByTestId('effective-address').waitFor();
}

async function changeCard(ctx) {
  const { change } = await latestChange(ctx);
  ctx.assert(change, 'The client has no address change card.');
  const card = ctx.page.getByRole('article', { name: `Address change ${change.id}` });
  await card.waitFor();
  return { card, change };
}

async function approveThroughUi(ctx, role) {
  await openClient(ctx, role);
  const { card } = await changeCard(ctx);
  const button = card.getByRole('button', { name: 'Approve address change' });
  await button.waitFor();
  await button.click();
  await ctx.page.locator('main .notice').waitFor();
}

async function attemptApproval(ctx, actor) {
  const { change } = await latestChange(ctx);
  ctx.assert(change, 'There is no address change to approve.');
  const result = await request(ctx, 'POST', `/api/address-changes/${change.id}/approve`, { actor });
  const state = scenarioState(ctx);
  state.lastAttempt = { ...result, actor, changeId: change.id };
  return result;
}

function sameAddress(a, b) {
  return (
    a &&
    b &&
    a.line1 === b.line1 &&
    a.city === b.city &&
    a.state === b.state &&
    a.postalCode === b.postalCode
  );
}

function formatAddress(address) {
  return `${address.line1}, ${address.city}, ${address.state} ${address.postalCode}`;
}

async function effectiveAddressText(ctx) {
  return (await ctx.page.getByTestId('effective-address').textContent()) ?? '';
}

function stepItem(card, label) {
  return card.getByRole('list', { name: 'Progress' }).locator('li').filter({ hasText: label });
}

async function expectStepState(ctx, card, label, expectedClass) {
  const item = stepItem(card, label);
  await item.waitFor();
  const classes = (await item.getAttribute('class')) ?? '';
  ctx.assert(
    classes.split(/\s+/).includes(expectedClass),
    `Expected the "${label}" step to be ${expectedClass.replace('is-', '')}, but its classes were "${classes}".`,
  );
  return item;
}

export default [
  // ---------------------------------------------------------------- Given: setup

  {
    patterns: [
      'a client in New Jersey has an out-of-state address change waiting for the Supervising Principal',
    ],
    run: async (ctx) => {
      beginScenario(ctx);
      await ensurePendingChange(ctx);
    },
  },
  {
    patterns: [
      'an out-of-state address change waiting for the Supervising Principal',
      'an out-of-state address change waiting for the Supervising Principal and a person who can act as both Supervising Principal and Tax Operations',
    ],
    run: async (ctx) => {
      beginScenario(ctx);
      await ensurePendingChange(ctx);
      scenarioState(ctx).dualPerson = DUAL_PERSON;
    },
  },
  {
    patterns: [
      'an out-of-state address change that a Supervising Principal has approved and that waits for Tax Operations',
    ],
    run: async (ctx) => {
      beginScenario(ctx);
      await ensurePrincipalApproved(ctx);
    },
  },
  {
    patterns: [
      'an out-of-state address change that a Supervising Principal and then a Tax Operations user have approved',
      'an out-of-state address change that both a Supervising Principal and a Tax Operations user have approved',
    ],
    run: async (ctx) => {
      beginScenario(ctx);
      await ensureFullyApproved(ctx);
    },
  },
  {
    patterns: ['an out-of-state address change that a Supervising Principal has just approved'],
    run: async (ctx) => {
      beginScenario(ctx);
      await ensurePendingChange(ctx);
      await approveThroughUi(ctx, 'SUPERVISING_PRINCIPAL');
    },
  },
  {
    patterns: ['an out-of-state address change that a Tax Operations user has just approved'],
    run: async (ctx) => {
      beginScenario(ctx);
      await ensurePrincipalApproved(ctx);
      await approveThroughUi(ctx, 'TAX_OPERATIONS');
    },
  },
  {
    patterns: ['the app is open on any page'],
    run: async (ctx) => {
      beginScenario(ctx);
      await ctx.page.goto(`${baseUrl(ctx)}/clients`);
      await ctx.page.getByLabel('Acting as').waitFor();
    },
  },
  {
    patterns: ['the user is acting as Tax Operations'],
    run: async (ctx) => {
      beginScenario(ctx);
      await setRole(ctx, 'TAX_OPERATIONS');
    },
  },

  // ---------------------------------------------------------------- When: actions

  {
    patterns: ['a Supervising Principal approves the change'],
    run: async (ctx) => {
      await approveThroughUi(ctx, 'SUPERVISING_PRINCIPAL');
    },
  },
  {
    patterns: ['a Tax Operations user approves the change'],
    run: async (ctx) => {
      await approveThroughUi(ctx, 'TAX_OPERATIONS');
    },
  },
  {
    patterns: ['a Tax Operations user attempts to approve the change'],
    run: async (ctx) => {
      await attemptApproval(ctx, ACTORS.TAX_OPERATIONS);
    },
  },
  {
    patterns: ['an Advisor attempts to approve the change'],
    run: async (ctx) => {
      await attemptApproval(ctx, ACTORS.ADVISOR);
    },
  },
  {
    patterns: ['a Supervising Principal attempts to approve the change again'],
    run: async (ctx) => {
      await attemptApproval(ctx, ACTORS.SUPERVISING_PRINCIPAL);
    },
  },
  {
    patterns: ['a Tax Operations user opens the client page'],
    run: async (ctx) => {
      await openClient(ctx, 'TAX_OPERATIONS');
    },
  },
  {
    patterns: ['a Supervising Principal opens the client page'],
    run: async (ctx) => {
      await openClient(ctx, 'SUPERVISING_PRINCIPAL');
    },
  },
  {
    patterns: [
      'that same person gives the Supervising Principal approval and then attempts the Tax Operations approval',
    ],
    run: async (ctx) => {
      const person = scenarioState(ctx).dualPerson || DUAL_PERSON;
      const first = await request(
        ctx,
        'POST',
        `/api/address-changes/${(await latestChange(ctx)).change.id}/approve`,
        { actor: { name: person.name, role: 'SUPERVISING_PRINCIPAL' } },
      );
      ctx.assert(
        first.ok,
        `The Supervising Principal approval by ${person.name} was expected to succeed but failed (${first.status}): ${JSON.stringify(first.body)}`,
      );
      const second = await attemptApproval(ctx, {
        name: person.name,
        role: 'TAX_OPERATIONS',
      });
      scenarioState(ctx).lastAttempt = second;
    },
  },
  {
    patterns: ['the change history is shown'],
    run: async (ctx) => {
      await openClient(ctx, 'ADVISOR');
      const { card } = await changeCard(ctx);
      await card.locator('section[aria-label="History"]').waitFor();
    },
  },
  {
    patterns: ['the change card is shown'],
    run: async (ctx) => {
      await openClient(ctx, 'ADVISOR');
      await changeCard(ctx);
    },
  },
  {
    patterns: ['the client page shows the result'],
    run: async (ctx) => {
      await ctx.page.locator('main .notice').waitFor();
    },
  },
  {
    patterns: ['the user opens the acting-as picker in the top bar'],
    run: async (ctx) => {
      await openApp(ctx);
      await ctx.page.getByLabel('Acting as').click();
    },
  },
  {
    patterns: ['the top bar is shown'],
    run: async (ctx) => {
      await ctx.page.locator('header.topbar').waitFor();
    },
  },

  // ---------------------------------------------------------------- Then: checks

  {
    patterns: ['the change is still waiting for approval, now from Tax Operations'],
    run: async (ctx) => {
      const { change } = await latestChange(ctx);
      ctx.assert(
        change.status === 'PENDING_TAX_OPERATIONS_APPROVAL',
        `Expected the change to wait for Tax Operations, but its status is ${change.status}.`,
      );
      const { card } = await changeCard(ctx);
      ctx.assert(
        await card.getByText(/Waiting for (the )?Tax Operations/i).count(),
        'The change card does not name Tax Operations as the role whose approval is awaited.',
      );
    },
  },
  {
    patterns: ["the client's mailing address is still the New Jersey address"],
    run: async (ctx) => {
      const { view } = await latestChange(ctx);
      ctx.assert(
        sameAddress(view.client.effectiveAddress, NJ_ADDRESS),
        `Expected the mailing address to remain ${formatAddress(NJ_ADDRESS)}, but it is ${formatAddress(view.client.effectiveAddress)}.`,
      );
      const shown = await effectiveAddressText(ctx);
      ctx.assert(
        shown.includes('Princeton') && shown.includes('NJ'),
        `The client page shows "${shown}" instead of the New Jersey address.`,
      );
    },
  },
  {
    patterns: ['the proposed address is not yet effective'],
    run: async (ctx) => {
      const { view, change } = await latestChange(ctx);
      ctx.assert(
        change.status !== 'EFFECTIVE',
        `The proposed address is already effective (change status ${change.status}).`,
      );
      ctx.assert(
        !sameAddress(view.client.effectiveAddress, change.proposedAddress),
        'The proposed address is already the client’s mailing address.',
      );
      const shown = await effectiveAddressText(ctx);
      ctx.assert(
        !shown.includes(change.proposedAddress.line1),
        `The proposed street "${change.proposedAddress.line1}" is already shown as the mailing address.`,
      );
    },
  },
  {
    patterns: ["the client's mailing address is the proposed out-of-state address"],
    run: async (ctx) => {
      const { view, change } = await latestChange(ctx);
      ctx.assert(
        sameAddress(view.client.effectiveAddress, change.proposedAddress),
        `Expected ${formatAddress(change.proposedAddress)}, but the mailing address is ${formatAddress(view.client.effectiveAddress)}.`,
      );
      const shown = await effectiveAddressText(ctx);
      ctx.assert(
        shown.includes(change.proposedAddress.line1) &&
          shown.includes(change.proposedAddress.city) &&
          shown.includes(change.proposedAddress.state),
        `The client page shows "${shown}" instead of the proposed address ${formatAddress(change.proposedAddress)}.`,
      );
    },
  },
  {
    patterns: ['the change is no longer waiting for anyone'],
    run: async (ctx) => {
      const { change } = await latestChange(ctx);
      ctx.assert(
        change.status === 'EFFECTIVE',
        `Expected the change to be effective and waiting for nobody, but its status is ${change.status}.`,
      );
      const { card } = await changeCard(ctx);
      ctx.assert(
        (await card.getByRole('button', { name: 'Approve address change' }).count()) === 0,
        'The change card still offers an approve button.',
      );
    },
  },
  {
    patterns: ['the approval is refused'],
    run: async (ctx) => {
      const state = scenarioState(ctx);
      const attempt = state.lastAttempt;
      ctx.assert(attempt, 'No approval attempt was recorded.');
      ctx.assert(
        !attempt.ok,
        `Expected the approval by ${attempt.actor.name} (${ROLE_LABELS[attempt.actor.role]}) to be refused, but the API accepted it.`,
      );
      ctx.assert(
        attempt.status === 403 || attempt.body?.error?.code === 'FORBIDDEN',
        `Expected a forbidden/refused approval, but the API answered ${attempt.status}: ${JSON.stringify(attempt.body)}`,
      );
    },
  },
  {
    patterns: ['the second approval is refused'],
    run: async (ctx) => {
      const state = scenarioState(ctx);
      const attempt = state.lastAttempt;
      ctx.assert(attempt, 'No second approval attempt was recorded.');
      const person = state.dualPerson || DUAL_PERSON;
      const actorName = attempt.actor?.name || person.name;
      const actorRole = attempt.actor
        ? ROLE_LABELS[attempt.actor.role]
        : ROLE_LABELS.TAX_OPERATIONS;
      ctx.assert(
        !attempt.ok,
        `Expected the second approval by ${actorName} (${actorRole}) to be refused, but the API accepted it.`,
      );
      ctx.assert(
        attempt.status === 403 || attempt.body?.error?.code === 'FORBIDDEN',
        `Expected a forbidden/refused second approval from ${actorName} (${actorRole}), but the API answered ${attempt.status}: ${JSON.stringify(attempt.body)}`,
      );
    },
  },
  {
    patterns: ['the change still waits for the Supervising Principal'],
    run: async (ctx) => {
      const { change } = await latestChange(ctx);
      ctx.assert(
        change.status === 'PENDING_PRINCIPAL_APPROVAL',
        `Expected the change to still wait for the Supervising Principal, but its status is ${change.status}.`,
      );
    },
  },
  {
    patterns: ['the change still waits for Tax Operations'],
    run: async (ctx) => {
      const { change } = await latestChange(ctx);
      ctx.assert(
        change.status === 'PENDING_TAX_OPERATIONS_APPROVAL',
        `Expected the change to still wait for Tax Operations, but its status is ${change.status}.`,
      );
    },
  },
  {
    patterns: ["the client's mailing address is unchanged"],
    run: async (ctx) => {
      const { view } = await latestChange(ctx);
      ctx.assert(
        sameAddress(view.client.effectiveAddress, NJ_ADDRESS),
        `Expected the mailing address to remain unchanged at ${formatAddress(NJ_ADDRESS)}, but it is ${formatAddress(view.client.effectiveAddress)}.`,
      );
    },
  },
  {
    patterns: ['no approve button is shown for the change'],
    run: async (ctx) => {
      const { card } = await changeCard(ctx);
      ctx.assert(
        (await card.getByRole('button', { name: 'Approve address change' }).count()) === 0,
        'An approve button is shown even though the current role cannot approve at this stage.',
      );
    },
  },
  {
    patterns: ['a note names the Supervising Principal as the role whose approval is awaited'],
    run: async (ctx) => {
      const { card } = await changeCard(ctx);
      const note = card.getByText(/Waiting for (the )?Supervising Principal/i);
      ctx.assert(
        (await note.count()) > 0,
        'The change card has no note naming the Supervising Principal as the role whose approval is awaited.',
      );
    },
  },
  {
    patterns: ['a note names Tax Operations as the role whose approval is awaited'],
    run: async (ctx) => {
      const { card } = await changeCard(ctx);
      const note = card.getByText(/Waiting for (the )?Tax Operations/i);
      ctx.assert(
        (await note.count()) > 0,
        'The change card has no note naming Tax Operations as the role whose approval is awaited.',
      );
    },
  },
  {
    patterns: [
      "it records both approvals, each with the name of the person who gave it, that person's role and the time",
    ],
    run: async (ctx) => {
      const { change } = await latestChange(ctx);
      const approvals = change.history.filter((event) => event.action === 'Approved');
      ctx.assert(
        approvals.length === 2,
        `Expected the history to record both approvals, but it has ${approvals.length} approval entries.`,
      );

      const { card } = await changeCard(ctx);
      const history = card.locator('section[aria-label="History"]');
      await history.waitFor();
      const items = history.locator('li');

      for (const approval of approvals) {
        const roleLabel = ROLE_LABELS[approval.role];
        const item = items
          .filter({ hasText: approval.actor })
          .filter({ hasText: roleLabel })
          .filter({ hasText: approval.action });
        ctx.assert(
          (await item.count()) > 0,
          `The history does not show the ${roleLabel} approval by ${approval.actor}.`,
        );
        const time = item.first().locator('time');
        ctx.assert(
          (await time.count()) > 0,
          `The history entry for ${approval.actor} does not show a time.`,
        );
        const dateTime = await time.first().getAttribute('datetime');
        const timeText = (await time.first().textContent())?.trim() ?? '';
        ctx.assert(
          dateTime === approval.at && timeText.length > 0,
          `The history entry for ${approval.actor} does not show the approval time ${approval.at}.`,
        );
      }
    },
  },
  {
    patterns: ['the earlier history entries are unchanged'],
    run: async (ctx) => {
      const { change } = await latestChange(ctx);
      const initial = scenarioState(ctx).initialHistory;
      if (initial) {
        const current = change.history.slice(0, initial.length);
        ctx.assert(
          JSON.stringify(current) === JSON.stringify(initial),
          'The earlier history entries changed after the approvals were added.',
        );
      }

      const { card } = await changeCard(ctx);
      const items = card.locator('section[aria-label="History"]').locator('li');
      const firstActions = await items.locator('b').allTextContents();
      ctx.assert(
        firstActions[0] === 'Address change requested',
        `The first history entry is "${firstActions[0]}" instead of "Address change requested".`,
      );
      ctx.assert(
        firstActions[1] === 'Sent for approval',
        `The second history entry is "${firstActions[1]}" instead of "Sent for approval".`,
      );
    },
  },
  {
    patterns: ['the Supervising Principal approval step is shown as done'],
    run: async (ctx) => {
      const { card } = await changeCard(ctx);
      await expectStepState(ctx, card, 'Supervising Principal approval', 'is-done');
    },
  },
  {
    patterns: ['the Tax Operations approval step is shown as the one waiting for a person'],
    run: async (ctx) => {
      const { card } = await changeCard(ctx);
      const item = await expectStepState(ctx, card, 'Tax Operations approval', 'is-current');
      ctx.assert(
        (await item.getAttribute('aria-current')) === 'step',
        'The Tax Operations approval step is not marked as the one currently waiting for a person.',
      );
    },
  },
  {
    patterns: ['the in-effect step is still shown as to come'],
    run: async (ctx) => {
      const { card } = await changeCard(ctx);
      await expectStepState(ctx, card, 'In effect', 'is-upcoming');
    },
  },
  {
    patterns: ['both approval steps are shown as done'],
    run: async (ctx) => {
      const { card } = await changeCard(ctx);
      await expectStepState(ctx, card, 'Supervising Principal approval', 'is-done');
      await expectStepState(ctx, card, 'Tax Operations approval', 'is-done');
    },
  },
  {
    patterns: ['the in-effect step is shown as reached'],
    run: async (ctx) => {
      const { card } = await changeCard(ctx);
      await expectStepState(ctx, card, 'In effect', 'is-done');
    },
  },
  {
    patterns: ['the user is told the change now waits for Tax Operations'],
    run: async (ctx) => {
      const notice = ctx.page.locator('main .notice');
      await notice.waitFor();
      const text = (await notice.textContent()) ?? '';
      ctx.assert(
        /Tax Operations/i.test(text) && /wait|approv/i.test(text),
        `The result message does not say the change now waits for Tax Operations: "${text.trim()}"`,
      );
    },
  },
  {
    patterns: ['the user is told the new address is not yet effective'],
    run: async (ctx) => {
      const notice = ctx.page.locator('main .notice');
      await notice.waitFor();
      const text = (await notice.textContent()) ?? '';
      ctx.assert(
        /not yet effective/i.test(text),
        `The result message does not say the new address is not yet effective: "${text.trim()}"`,
      );
    },
  },
  {
    patterns: ['the user is told the new address is effective'],
    run: async (ctx) => {
      const notice = ctx.page.locator('main .notice');
      await notice.waitFor();
      const text = (await notice.textContent()) ?? '';
      ctx.assert(
        /effective/i.test(text) && !/not yet effective/i.test(text),
        `The result message does not report the new address as effective: "${text.trim()}"`,
      );
    },
  },
  {
    patterns: ['Tax Operations is offered alongside Advisor, Supervising Principal and Operations'],
    run: async (ctx) => {
      const options = await ctx.page.getByLabel('Acting as').locator('option').allTextContents();
      for (const label of ['Advisor', 'Supervising Principal', 'Operations', 'Tax Operations']) {
        ctx.assert(
          options.some((option) => option.trim() === label),
          `The acting-as picker does not offer "${label}". Options: ${options.join(', ')}`,
        );
      }
    },
  },
  {
    patterns: ["it shows the name and initials of that role's own demo user"],
    run: async (ctx) => {
      const topbar = ctx.page.locator('header.topbar');
      await topbar.waitFor();
      const userChip = topbar.locator('.user-chip');
      const text = (await userChip.textContent()) ?? '';
      ctx.assert(
        text.includes('Taylor Brooks'),
        `The top bar does not show the Tax Operations demo user Taylor Brooks: "${text.trim()}"`,
      );
      ctx.assert(
        text.includes('TB'),
        `The top bar does not show the initials TB for Taylor Brooks: "${text.trim()}"`,
      );
    },
  },
];
