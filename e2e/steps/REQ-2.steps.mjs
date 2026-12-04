/* eslint-disable -- generated code */

// State shared by the steps of one scenario. The factory resets the app data from
// seed/db.json before each scenario, and its scenarios run one at a time.
const scenario = {};

const ADVISOR = { name: 'Alex Morgan', role: 'ADVISOR' };
const PRINCIPAL = { name: 'Priya Shah', role: 'SUPERVISING_PRINCIPAL' };
const TAX_OPERATIONS = { name: 'Riley Chen', role: 'TAX_OPERATIONS' };

const NEW_YORK = {
  line1: '200 Park Avenue',
  city: 'New York',
  state: 'NY',
  postalCode: '10166',
};

function appUrl(ctx, path) {
  return `${String(ctx.baseUrl).replace(/\/+$/, '')}${path}`;
}

async function getJson(ctx, path) {
  const response = await ctx.page.request.get(appUrl(ctx, path));
  const body = await response.json().catch(() => null);
  return { response, body };
}

async function postJson(ctx, path, data) {
  const response = await ctx.page.request.post(appUrl(ctx, path), { data });
  const body = await response.json().catch(() => null);
  return { response, body };
}

function formatAddress(address) {
  return `${address.line1}, ${address.city}, ${address.state} ${address.postalCode}`;
}

function normalize(value) {
  return String(value ?? '')
    .replace(/\s+/g, ' ')
    .trim();
}

function sameAddress(a, b) {
  return normalize(formatAddress(a)).toUpperCase() === normalize(formatAddress(b)).toUpperCase();
}

function rememberClient(client, change) {
  scenario.clientId = client.id;
  scenario.initialAddress = { ...client.effectiveAddress };
  scenario.changeId = change.id;
  scenario.proposedAddress = { ...change.proposedAddress };
}

/** Creates an out-of-state change through the API, optionally with the first approval already in. */
async function setUpOutOfStateChange(ctx, { principalApproved = false } = {}) {
  const { body } = await getJson(ctx, '/api/clients');
  const clients = body?.clients ?? [];
  const client = clients.find((candidate) => !candidate.pendingChangeStatus) ?? clients[0];
  ctx.assert(client, 'The app has no client to use for an address change.');

  const created = await postJson(ctx, `/api/clients/${client.id}/address-changes`, {
    actor: ADVISOR,
    proposedAddress: NEW_YORK,
  });
  ctx.assert(
    created.response.ok(),
    `Could not create the address change (HTTP ${created.response.status()}).`,
  );
  const change = created.body?.addressChanges?.[0];
  ctx.assert(change, 'The created address change is missing from the client response.');
  rememberClient(created.body.client, change);

  if (principalApproved) {
    const approved = await postJson(ctx, `/api/address-changes/${change.id}/approve`, {
      actor: PRINCIPAL,
    });
    ctx.assert(
      approved.response.ok(),
      `Could not record the Supervising Principal approval (HTTP ${approved.response.status()}).`,
    );
  }
}

async function getClientView(ctx) {
  ctx.assert(scenario.clientId, 'No client was set up by an earlier step.');
  const { response, body } = await getJson(ctx, `/api/clients/${scenario.clientId}`);
  ctx.assert(response.ok(), `Could not load client ${scenario.clientId}.`);
  return body;
}

async function getChange(ctx) {
  const view = await getClientView(ctx);
  const change = view.addressChanges.find((candidate) => candidate.id === scenario.changeId);
  ctx.assert(change, `Could not find address change ${scenario.changeId}.`);
  return { view, change };
}

function changeCard(ctx) {
  ctx.assert(scenario.changeId, 'No address change was set up by an earlier step.');
  return ctx.page.getByRole('article', { name: `Address change ${scenario.changeId}` });
}

async function actAs(ctx, role) {
  const picker = ctx.page.getByLabel('Acting as');
  if ((await picker.count()) === 0) {
    await ctx.page.goto(appUrl(ctx, '/clients'));
  }
  await ctx.page.getByLabel('Acting as').selectOption(role);
  await ctx.page.waitForFunction(
    (selected) => window.localStorage.getItem('advisor-workstation.role') === selected,
    role,
  );
}

async function openClientPageAs(ctx, role) {
  await actAs(ctx, role);
  await ctx.page.goto(appUrl(ctx, `/clients/${scenario.clientId}`));
  const card = changeCard(ctx);
  await card.waitFor({ state: 'visible' });
  return card;
}

async function openClientPage(ctx) {
  ctx.assert(scenario.clientId, 'No client was set up by an earlier step.');
  await ctx.page.goto(appUrl(ctx, `/clients/${scenario.clientId}`));
  const card = changeCard(ctx);
  await card.waitFor({ state: 'visible' });
  return card;
}

async function approveChangeThroughScreen(ctx, role) {
  const card = await openClientPageAs(ctx, role);
  const button = card.getByRole('button', { name: 'Approve address change' });
  ctx.assert(await button.isVisible(), `The approval action is not offered to a ${role}.`);
  await button.click();
  await button.waitFor({ state: 'hidden' });
}

async function progressSteps(card) {
  const progress = card.getByRole('list', { name: 'Progress' });
  const items = progress.getByRole('listitem');
  const count = await items.count();
  const steps = [];
  for (let index = 0; index < count; index += 1) {
    const item = items.nth(index);
    steps.push({
      text: normalize(await item.innerText()),
      current: (await item.getAttribute('aria-current')) === 'step',
      className: (await item.getAttribute('class')) ?? '',
    });
  }
  return steps;
}

function stepMentioning(steps, name) {
  return steps.find((step) => step.text.toLowerCase().includes(name.toLowerCase()));
}

async function assertEffectiveAddress(ctx, expected, message) {
  const view = await getClientView(ctx);
  ctx.assert(
    sameAddress(view.client.effectiveAddress, expected),
    `${message} The stored address is ${formatAddress(view.client.effectiveAddress)}.`,
  );

  const path = `/clients/${scenario.clientId}`;
  if (new URL(ctx.page.url()).pathname !== path) {
    await ctx.page.goto(appUrl(ctx, path));
  }
  const shown = ctx.page.getByTestId('effective-address');
  await shown.waitFor({ state: 'visible' });
  ctx.assert(
    normalize(await shown.innerText()).toUpperCase() ===
      normalize(formatAddress(expected)).toUpperCase(),
    `${message} The page shows ${normalize(await shown.innerText())}.`,
  );
}

async function assertApprovalRecorded(ctx, roleCode, roleLabel, actorName) {
  const { change } = await getChange(ctx);
  const approval = change.history.find(
    (event) => event.action === 'Approved' && event.role === roleCode,
  );
  ctx.assert(approval, `The change history has no ${roleLabel} approval.`);
  ctx.assert(
    approval.actor === actorName,
    `The recorded approver is ${approval.actor}, not ${actorName}.`,
  );
  ctx.assert(
    typeof approval.at === 'string' && !Number.isNaN(Date.parse(approval.at)),
    'The recorded approval has no valid time.',
  );

  const card = changeCard(ctx);
  if ((await card.count()) > 0) {
    const history = card.locator('section[aria-label="History"]');
    if ((await history.count()) > 0) {
      const entry = history.locator('ol > li').filter({ hasText: actorName }).first();
      ctx.assert((await entry.count()) > 0, `The change history does not show ${actorName}.`);
      ctx.assert(
        normalize(await entry.innerText())
          .toLowerCase()
          .includes(roleLabel.toLowerCase()),
        `The change history does not show the ${roleLabel} role for ${actorName}.`,
      );
      ctx.assert((await entry.locator('time').count()) > 0, 'The approval shows no time.');
    }
  }
}

export default [
  {
    patterns: ['a client whose mailing address is in New Jersey'],
    run: async (ctx) => {
      const { body } = await getJson(ctx, '/api/clients');
      const clients = body?.clients ?? [];
      const client = clients.find((candidate) => candidate.effectiveAddress.state === 'NJ');
      ctx.assert(client, 'The app has no client with a New Jersey mailing address.');
      scenario.clientId = client.id;
      scenario.initialAddress = { ...client.effectiveAddress };
      scenario.changeId = undefined;
      scenario.proposedAddress = undefined;
    },
  },
  {
    patterns: ['the acting role is Advisor'],
    run: async (ctx) => {
      await actAs(ctx, 'ADVISOR');
    },
  },
  {
    patterns: ['the advisor proposes a valid mailing address in New York'],
    run: async (ctx) => {
      ctx.assert(scenario.clientId, 'No client was set up by an earlier step.');
      await actAs(ctx, 'ADVISOR');
      await ctx.page.goto(appUrl(ctx, `/clients/${scenario.clientId}`));

      await ctx.page.getByLabel('Street address').fill(NEW_YORK.line1);
      await ctx.page.getByLabel('City', { exact: true }).fill(NEW_YORK.city);
      await ctx.page.getByLabel('State', { exact: true }).selectOption(NEW_YORK.state);
      await ctx.page.getByLabel('ZIP code').fill(NEW_YORK.postalCode);
      await ctx.page.getByRole('button', { name: 'Submit address change' }).click();

      const card = ctx.page.getByRole('article', { name: /Address change AC-/ }).first();
      await card.waitFor({ state: 'visible' });
      scenario.changeId = (await card.getAttribute('aria-label')).replace('Address change ', '');
      scenario.proposedAddress = { ...NEW_YORK };
    },
  },
  {
    patterns: ['the change is accepted and waits for approval'],
    run: async (ctx) => {
      const { change } = await getChange(ctx);
      ctx.assert(change.status !== 'EFFECTIVE', 'The change is already effective.');
      const card = changeCard(ctx);
      ctx.assert(await card.isVisible(), 'The change card is not shown.');
      const text = normalize(await card.innerText()).toLowerCase();
      ctx.assert(
        text.includes('awaiting approval') || text.includes('waiting for approval'),
        'The change does not show that it is waiting for approval.',
      );
    },
  },
  {
    patterns: ['the change waits first for the Supervising Principal and then for Tax Operations'],
    run: async (ctx) => {
      const card = changeCard(ctx);
      const steps = await progressSteps(card);
      const principal = steps.findIndex((step) =>
        step.text.toLowerCase().includes('supervising principal'),
      );
      const tax = steps.findIndex((step) => step.text.toLowerCase().includes('tax operations'));
      ctx.assert(principal >= 0, 'The progress has no Supervising Principal step.');
      ctx.assert(tax >= 0, 'The progress has no Tax Operations step.');
      ctx.assert(
        principal < tax,
        'The Supervising Principal step does not come before the Tax Operations step.',
      );
    },
  },
  {
    patterns: [
      "the client's mailing address is still the New Jersey address",
      "the client's mailing address is still the previous address",
      "the client's mailing address is unchanged",
    ],
    run: async (ctx) => {
      ctx.assert(scenario.initialAddress, 'No previous mailing address was set up.');
      await assertEffectiveAddress(
        ctx,
        scenario.initialAddress,
        "The client's mailing address changed when it should not have.",
      );
    },
  },
  {
    patterns: ['a client has an out-of-state address change waiting for the Supervising Principal'],
    run: async (ctx) => {
      await setUpOutOfStateChange(ctx, { principalApproved: false });
    },
  },
  {
    patterns: ['a Supervising Principal approves the change'],
    run: async (ctx) => {
      await approveChangeThroughScreen(ctx, 'SUPERVISING_PRINCIPAL');
    },
  },
  {
    patterns: ["the change history records the approval with the approver's name, role and time"],
    run: async (ctx) => {
      await assertApprovalRecorded(
        ctx,
        'SUPERVISING_PRINCIPAL',
        'Supervising Principal',
        PRINCIPAL.name,
      );
    },
  },
  {
    patterns: [
      'the change shows as waiting for Tax Operations',
      'the change shows that it is waiting for Tax Operations',
    ],
    run: async (ctx) => {
      const card = changeCard(ctx);
      const steps = await progressSteps(card);
      const current = steps.find((step) => step.current);
      ctx.assert(current, 'The change shows no step waiting for a person.');
      ctx.assert(
        current.text.toLowerCase().includes('tax operations'),
        `The change is waiting for ${current.text}, not Tax Operations.`,
      );
    },
  },
  {
    patterns: [
      'a client has an out-of-state address change that the Supervising Principal has approved and that is waiting for Tax Operations',
    ],
    run: async (ctx) => {
      await setUpOutOfStateChange(ctx, { principalApproved: true });
    },
  },
  {
    patterns: ['a Tax Operations user approves the change'],
    run: async (ctx) => {
      await approveChangeThroughScreen(ctx, 'TAX_OPERATIONS');
    },
  },
  {
    patterns: ["the proposed address becomes the client's effective mailing address"],
    run: async (ctx) => {
      ctx.assert(scenario.proposedAddress, 'No proposed address was set up.');
      await assertEffectiveAddress(
        ctx,
        scenario.proposedAddress,
        'The proposed address did not become the client’s effective mailing address.',
      );
    },
  },
  {
    patterns: [
      "the change history records the Tax Operations approval with the approver's name, role and time",
    ],
    run: async (ctx) => {
      await assertApprovalRecorded(ctx, 'TAX_OPERATIONS', 'Tax Operations', TAX_OPERATIONS.name);
    },
  },
  {
    patterns: ['a Supervising Principal opens the client page'],
    run: async (ctx) => {
      await openClientPageAs(ctx, 'SUPERVISING_PRINCIPAL');
    },
  },
  {
    patterns: ['the approval action is offered for that change'],
    run: async (ctx) => {
      const card = changeCard(ctx);
      const button = card.getByRole('button', { name: 'Approve address change' });
      ctx.assert(await button.isVisible(), 'The approval action is not offered for the change.');
    },
  },
  {
    patterns: ['a Tax Operations user opens the client page'],
    run: async (ctx) => {
      await openClientPageAs(ctx, 'TAX_OPERATIONS');
    },
  },
  {
    patterns: ['no approval action is offered for that change'],
    run: async (ctx) => {
      const card = changeCard(ctx);
      ctx.assert(
        (await card.getByRole('button', { name: 'Approve address change' }).count()) === 0,
        'An approval action is offered for a change the acting role cannot approve.',
      );
    },
  },
  {
    patterns: ['the change shows that it is waiting for the Supervising Principal'],
    run: async (ctx) => {
      const card = changeCard(ctx);
      const steps = await progressSteps(card);
      const current = steps.find((step) => step.current);
      ctx.assert(current, 'The change shows no step waiting for a person.');
      ctx.assert(
        current.text.toLowerCase().includes('supervising principal'),
        `The change is waiting for ${current.text}, not the Supervising Principal.`,
      );
    },
  },
  {
    patterns: ['an Advisor submits an approval for that change'],
    run: async (ctx) => {
      ctx.assert(scenario.changeId, 'No address change was set up by an earlier step.');
      scenario.refusal = await postJson(ctx, `/api/address-changes/${scenario.changeId}/approve`, {
        actor: ADVISOR,
      });
    },
  },
  {
    patterns: ['the API refuses the approval as forbidden'],
    run: async (ctx) => {
      ctx.assert(scenario.refusal, 'No approval was submitted by an earlier step.');
      const { response, body } = scenario.refusal;
      ctx.assert(response.status() === 403, `The API answered ${response.status()}, not 403.`);
      ctx.assert(
        String(body?.error?.code ?? '').toUpperCase() === 'FORBIDDEN',
        'The API did not refuse the approval as forbidden.',
      );
    },
  },
  {
    patterns: ['the change is still waiting for the Supervising Principal'],
    run: async (ctx) => {
      const { change } = await getChange(ctx);
      ctx.assert(
        change.status === 'PENDING_PRINCIPAL_APPROVAL',
        `The change is ${change.status}, not waiting for the Supervising Principal.`,
      );
    },
  },
  {
    patterns: ['the same person submits the Tax Operations approval for that change'],
    run: async (ctx) => {
      ctx.assert(scenario.changeId, 'No address change was set up by an earlier step.');
      scenario.refusal = await postJson(ctx, `/api/address-changes/${scenario.changeId}/approve`, {
        actor: { name: PRINCIPAL.name, role: 'TAX_OPERATIONS' },
      });
    },
  },
  {
    patterns: ['the API refuses the approval'],
    run: async (ctx) => {
      ctx.assert(scenario.refusal, 'No approval was submitted by an earlier step.');
      ctx.assert(
        scenario.refusal.response.status() >= 400,
        `The API accepted the approval (HTTP ${scenario.refusal.response.status()}).`,
      );
    },
  },
  {
    patterns: ['the change is still waiting for Tax Operations'],
    run: async (ctx) => {
      const { change } = await getChange(ctx);
      ctx.assert(
        change.status === 'PENDING_TAX_OPERATIONS_APPROVAL',
        `The change is ${change.status}, not waiting for Tax Operations.`,
      );
    },
  },
  {
    patterns: ['the change card is shown'],
    run: async (ctx) => {
      await openClientPage(ctx);
    },
  },
  {
    patterns: [
      'the progress shows a Supervising Principal step and a separate Tax Operations step',
    ],
    run: async (ctx) => {
      const card = changeCard(ctx);
      const steps = await progressSteps(card);
      const principal = stepMentioning(steps, 'Supervising Principal');
      const tax = stepMentioning(steps, 'Tax Operations');
      ctx.assert(principal, 'The progress shows no Supervising Principal step.');
      ctx.assert(tax, 'The progress shows no Tax Operations step.');
      ctx.assert(principal !== tax, 'The two approvals share one step instead of being separate.');
    },
  },
  {
    patterns: ['the Supervising Principal step is the step waiting for a person'],
    run: async (ctx) => {
      const card = changeCard(ctx);
      const steps = await progressSteps(card);
      const current = steps.find((step) => step.current);
      ctx.assert(current, 'The progress shows no step waiting for a person.');
      ctx.assert(
        current.text.toLowerCase().includes('supervising principal'),
        `The step waiting for a person is ${current.text}.`,
      );
    },
  },
  {
    patterns: ['the Tax Operations step is not yet waiting for a person'],
    run: async (ctx) => {
      const card = changeCard(ctx);
      const steps = await progressSteps(card);
      const tax = stepMentioning(steps, 'Tax Operations');
      ctx.assert(tax, 'The progress shows no Tax Operations step.');
      ctx.assert(!tax.current, 'The Tax Operations step is already waiting for a person.');
    },
  },
  {
    patterns: ['the Tax Operations step is the step waiting for a person'],
    run: async (ctx) => {
      const card = changeCard(ctx);
      const steps = await progressSteps(card);
      const current = steps.find((step) => step.current);
      ctx.assert(current, 'The progress shows no step waiting for a person.');
      ctx.assert(
        current.text.toLowerCase().includes('tax operations'),
        `The step waiting for a person is ${current.text}.`,
      );
    },
  },
  {
    patterns: ['the Supervising Principal step shows that it is done'],
    run: async (ctx) => {
      const card = changeCard(ctx);
      const steps = await progressSteps(card);
      const principal = stepMentioning(steps, 'Supervising Principal');
      ctx.assert(principal, 'The progress shows no Supervising Principal step.');
      ctx.assert(
        principal.className.split(/\s+/).includes('is-done'),
        'The Supervising Principal step is not shown as done.',
      );
      ctx.assert(!principal.current, 'The Supervising Principal step still waits for a person.');
    },
  },
  {
    patterns: ['the app is open'],
    run: async (ctx) => {
      await ctx.page.goto(appUrl(ctx, '/clients'));
      await ctx.page.getByLabel('Acting as').waitFor({ state: 'visible' });
    },
  },
  {
    patterns: ['the user opens the acting role picker in the top bar'],
    run: async (ctx) => {
      const picker = ctx.page.getByLabel('Acting as');
      await picker.click();
    },
  },
  {
    patterns: ['Tax Operations is offered alongside Advisor, Supervising Principal and Operations'],
    run: async (ctx) => {
      const picker = ctx.page.getByLabel('Acting as');
      const labels = (await picker.locator('option').allTextContents()).map((label) =>
        normalize(label),
      );
      for (const role of ['Tax Operations', 'Advisor', 'Supervising Principal', 'Operations']) {
        ctx.assert(
          labels.includes(role),
          `The acting role picker does not offer ${role} (offers ${labels.join(', ')}).`,
        );
      }
    },
  },
  {
    patterns: ['choosing Tax Operations makes the user act as Tax Operations'],
    run: async (ctx) => {
      const picker = ctx.page.getByLabel('Acting as');
      await picker.selectOption({ label: 'Tax Operations' });
      ctx.assert(
        (await picker.inputValue()) === 'TAX_OPERATIONS',
        'Choosing Tax Operations did not make it the acting role.',
      );
      ctx.assert(
        (await ctx.page.evaluate(() => window.localStorage.getItem('advisor-workstation.role'))) ===
          'TAX_OPERATIONS',
        'The chosen Tax Operations role was not kept.',
      );
    },
  },
];
