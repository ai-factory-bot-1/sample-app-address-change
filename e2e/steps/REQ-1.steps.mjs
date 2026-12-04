/* eslint-disable -- generated code */

const USERS = {
  ADVISOR: { name: 'Alex Morgan', role: 'ADVISOR' },
  SUPERVISING_PRINCIPAL: { name: 'Priya Shah', role: 'SUPERVISING_PRINCIPAL' },
  TAX_OPERATIONS: { name: 'Taylor Brooks', role: 'TAX_OPERATIONS' },
  OPERATIONS: { name: 'Sam Rivera', role: 'OPERATIONS' },
};

const ROLE_LABELS = {
  ADVISOR: 'Advisor',
  SUPERVISING_PRINCIPAL: 'Supervising Principal',
  TAX_OPERATIONS: 'Tax Operations',
  OPERATIONS: 'Operations',
};

const NEW_YORK_ADDRESS = {
  line1: '350 West 42nd Street',
  city: 'New York',
  state: 'NY',
  postalCode: '10036',
};

const baseUrl = (ctx) => String(ctx.baseUrl).replace(/\/+$/, '');

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function apiRequest(ctx, method, path, body) {
  const url = `${baseUrl(ctx)}${path}`;
  const options = { headers: { 'content-type': 'application/json' } };
  const response =
    method === 'GET'
      ? await ctx.page.request.get(url, options)
      : await ctx.page.request.post(url, { ...options, data: body });
  let json;
  try {
    json = await response.json();
  } catch {
    json = undefined;
  }
  return { status: response.status(), body: json };
}

async function getClientView(ctx, clientId) {
  const response = await apiRequest(ctx, 'GET', `/api/clients/${clientId}`);
  if (response.status !== 200) {
    throw new Error(
      `Could not load client ${clientId}: HTTP ${response.status} ${JSON.stringify(response.body)}`,
    );
  }
  return response.body;
}

async function resolveClientId(ctx) {
  const match = /\/clients\/([\w-]+)/.exec(ctx.page.url());
  if (match) return match[1];
  if (ctx.e2eClientId) return ctx.e2eClientId;

  const response = await apiRequest(ctx, 'GET', '/api/clients');
  const clients = response.body?.clients ?? [];
  const newJersey = clients.find(
    (client) => String(client.effectiveAddress?.state ?? '').toUpperCase() === 'NJ',
  );
  const fallback = clients.find((client) => client.id === 'C-1001') ?? clients[0];
  if (!newJersey && !fallback) {
    throw new Error('The seed data has no client with a New Jersey address.');
  }
  ctx.e2eClientId = (newJersey ?? fallback).id;
  return ctx.e2eClientId;
}

async function setRole(ctx, role) {
  if (!/^https?:/.test(ctx.page.url())) {
    await ctx.page.goto(`${baseUrl(ctx)}/clients`);
  }
  const picker = ctx.page.getByLabel('Acting as');
  await picker.waitFor({ state: 'visible' });
  await picker.selectOption(role);
  await ctx.page
    .waitForFunction(
      (expected) => window.localStorage.getItem('advisor-workstation.role') === expected,
      role,
    )
    .catch(() => undefined);
}

async function openClient(ctx, clientId, role) {
  if (role) await setRole(ctx, role);
  await ctx.page.goto(`${baseUrl(ctx)}/clients/${clientId}`);
  await ctx.page.getByTestId('effective-address').waitFor({ state: 'visible' });
}

async function waitForChangeStatus(ctx, clientId, changeId, status) {
  for (let attempt = 0; attempt < 80; attempt += 1) {
    const view = await getClientView(ctx, clientId);
    const change = view.addressChanges.find((item) => item.id === changeId);
    if (change?.status === status) return change;
    if (status === 'EFFECTIVE' && change?.status === 'EFFECTIVE' && view.client.effectiveAddress) {
      return change;
    }
    await sleep(100);
  }
  const view = await getClientView(ctx, clientId);
  const change = view.addressChanges.find((item) => item.id === changeId);
  throw new Error(
    `Address change ${changeId} did not reach ${status}; it is ${change?.status ?? 'missing'}.`,
  );
}

async function proposeViaUi(ctx) {
  const clientId = await resolveClientId(ctx);
  ctx.e2eClientId = clientId;
  await setRole(ctx, 'ADVISOR');
  await openClient(ctx, clientId);

  const before = await getClientView(ctx, clientId);
  const knownIds = new Set(before.addressChanges.map((change) => change.id));

  await ctx.page.getByLabel('Street address').fill(NEW_YORK_ADDRESS.line1);
  await ctx.page.getByLabel('City').fill(NEW_YORK_ADDRESS.city);
  await ctx.page.getByLabel('State').selectOption(NEW_YORK_ADDRESS.state);
  await ctx.page.getByLabel('ZIP code').fill(NEW_YORK_ADDRESS.postalCode);
  await ctx.page.getByRole('button', { name: 'Submit address change' }).click();

  for (let attempt = 0; attempt < 80; attempt += 1) {
    const view = await getClientView(ctx, clientId);
    const newest = view.addressChanges[0];
    if (newest && !knownIds.has(newest.id)) {
      await ctx.page.locator('.notice').first().waitFor({ state: 'visible' });
      return newest;
    }
    await sleep(100);
  }
  throw new Error('The address change was not saved after submitting the form.');
}

async function createPendingChange(ctx) {
  const clientId = await resolveClientId(ctx);
  ctx.e2eClientId = clientId;
  const view = await getClientView(ctx, clientId);
  let pending = view.addressChanges.find((change) => change.status !== 'EFFECTIVE');

  if (!pending) {
    const response = await apiRequest(ctx, 'POST', `/api/clients/${clientId}/address-changes`, {
      actor: USERS.ADVISOR,
      proposedAddress: NEW_YORK_ADDRESS,
    });
    if (response.status !== 201) {
      throw new Error(
        `Could not create an out-of-state address change: HTTP ${response.status} ${JSON.stringify(
          response.body,
        )}`,
      );
    }
    pending = response.body.addressChanges[0];
  }
  return { clientId, change: pending };
}

async function createPendingPrincipal(ctx) {
  const { clientId, change } = await createPendingChange(ctx);
  if (change.status !== 'PENDING_PRINCIPAL_APPROVAL') {
    throw new Error(
      `Expected a change waiting for the Supervising Principal, got ${change.status}.`,
    );
  }
  return change;
}

async function createPendingTaxOperations(ctx) {
  const { clientId, change } = await createPendingChange(ctx);
  let current = change;

  if (current.status === 'PENDING_PRINCIPAL_APPROVAL') {
    const response = await apiRequest(ctx, 'POST', `/api/address-changes/${current.id}/approve`, {
      actor: USERS.SUPERVISING_PRINCIPAL,
    });
    if (response.status !== 200) {
      throw new Error(
        `The Supervising Principal could not approve the change: HTTP ${
          response.status
        } ${JSON.stringify(response.body)}`,
      );
    }
    current = response.body.addressChanges.find((item) => item.id === current.id);
  }

  if (current.status !== 'PENDING_TAX_OPERATIONS_APPROVAL') {
    throw new Error(`Expected a change waiting for Tax Operations, got ${current.status}.`);
  }
  ctx.e2eClientId = clientId;
  return current;
}

async function createEffectiveOutOfStateChange(ctx) {
  const clientId = await resolveClientId(ctx);
  ctx.e2eClientId = clientId;
  const view = await getClientView(ctx, clientId);
  let change = view.addressChanges.find((item) => item.changesState && item.status !== 'EFFECTIVE');
  if (!change) {
    change = view.addressChanges.find((item) => item.changesState && item.status === 'EFFECTIVE');
  }

  if (!change) {
    const response = await apiRequest(ctx, 'POST', `/api/clients/${clientId}/address-changes`, {
      actor: USERS.ADVISOR,
      proposedAddress: NEW_YORK_ADDRESS,
    });
    if (response.status !== 201) {
      throw new Error(
        `Could not create an out-of-state address change: HTTP ${response.status} ${JSON.stringify(
          response.body,
        )}`,
      );
    }
    change = response.body.addressChanges[0];
  }

  if (change.status === 'PENDING_PRINCIPAL_APPROVAL') {
    const response = await apiRequest(ctx, 'POST', `/api/address-changes/${change.id}/approve`, {
      actor: USERS.SUPERVISING_PRINCIPAL,
    });
    if (response.status !== 200) {
      throw new Error(
        `The Supervising Principal could not approve the change: HTTP ${
          response.status
        } ${JSON.stringify(response.body)}`,
      );
    }
    change = response.body.addressChanges.find((item) => item.id === change.id);
  }

  if (change.status === 'PENDING_TAX_OPERATIONS_APPROVAL') {
    const response = await apiRequest(ctx, 'POST', `/api/address-changes/${change.id}/approve`, {
      actor: USERS.TAX_OPERATIONS,
    });
    if (response.status !== 200) {
      throw new Error(
        `Tax Operations could not approve the change: HTTP ${response.status} ${JSON.stringify(
          response.body,
        )}`,
      );
    }
    change = response.body.addressChanges.find((item) => item.id === change.id);
  }

  if (change.status !== 'EFFECTIVE') {
    throw new Error(`Expected an effective out-of-state change, got ${change.status}.`);
  }
  return change;
}

async function approveLatestOnClientPage(ctx, role) {
  const clientId = await resolveClientId(ctx);
  ctx.e2eClientId = clientId;
  await setRole(ctx, role);
  await openClient(ctx, clientId);

  const view = await getClientView(ctx, clientId);
  const pending = view.addressChanges.find((change) => change.status !== 'EFFECTIVE');
  if (!pending) throw new Error('There is no address change waiting for approval.');

  const card = ctx.page.getByRole('article', { name: `Address change ${pending.id}` });
  const button = card.getByRole('button', { name: 'Approve address change' });
  await button.waitFor({ state: 'visible' });
  await button.click();

  const expected = role === 'TAX_OPERATIONS' ? 'EFFECTIVE' : 'PENDING_TAX_OPERATIONS_APPROVAL';
  const updated = await waitForChangeStatus(ctx, clientId, pending.id, expected);
  await ctx.page.locator('.notice').first().waitFor({ state: 'visible' });
  return updated;
}

async function postApprovalForLatest(ctx, actor) {
  const clientId = await resolveClientId(ctx);
  ctx.e2eClientId = clientId;
  const view = await getClientView(ctx, clientId);
  const pending = view.addressChanges.find((change) => change.status !== 'EFFECTIVE');
  if (!pending) throw new Error('There is no address change waiting for approval.');

  const response = await apiRequest(ctx, 'POST', `/api/address-changes/${pending.id}/approve`, {
    actor,
  });
  ctx.e2eLastApproval = { response, changeId: pending.id, clientId, actor };
  try {
    ctx.page.__req1LastApproval = ctx.e2eLastApproval;
  } catch {
    // Some runner contexts expose a read-only page; the request still happened.
  }
  return response;
}

async function latestChange(ctx) {
  const clientId = await resolveClientId(ctx);
  ctx.e2eClientId = clientId;
  const view = await getClientView(ctx, clientId);
  return { clientId, view, change: view.addressChanges[0] };
}

function changeCard(ctx, changeId) {
  return ctx.page.getByRole('article', { name: `Address change ${changeId}` });
}

function progressSteps(card) {
  return card.locator('ol[aria-label="Progress"] > li');
}

function stepWithText(card, text) {
  return progressSteps(card).filter({ hasText: text });
}

function rowForClient(ctx, clientName) {
  return ctx.page.getByRole('row').filter({ hasText: clientName });
}

export default [
  {
    patterns: ['a client whose mailing address is in New Jersey and an Advisor is acting'],
    run: async (ctx) => {
      const response = await apiRequest(ctx, 'GET', '/api/clients');
      const client = (response.body?.clients ?? []).find(
        (item) => String(item.effectiveAddress?.state ?? '').toUpperCase() === 'NJ',
      );
      ctx.assert(client, 'The app has no client whose mailing address is in New Jersey.');
      ctx.e2eClientId = client.id;
      await setRole(ctx, 'ADVISOR');
      await openClient(ctx, client.id);
    },
  },
  {
    patterns: ['the Advisor proposes a valid mailing address in New York'],
    run: async (ctx) => {
      const change = await proposeViaUi(ctx);
      ctx.e2eChangeId = change.id;
    },
  },
  {
    patterns: ['the change is saved as waiting for approval'],
    run: async (ctx) => {
      const { change } = await latestChange(ctx);
      ctx.assert(
        change && change.status !== 'EFFECTIVE',
        'The newly proposed address change was not saved as waiting for approval.',
      );
      const card = changeCard(ctx, change.id);
      await card.waitFor({ state: 'visible' });
      ctx.assert(
        /awaiting approval/i.test(await card.innerText()),
        'The change card does not show the change as awaiting approval.',
      );
    },
  },
  {
    patterns: ['the change waits first for the Supervising Principal and then for Tax Operations'],
    run: async (ctx) => {
      const { change } = await latestChange(ctx);
      ctx.assert(
        change?.status === 'PENDING_PRINCIPAL_APPROVAL',
        `Expected the change to wait for the Supervising Principal first, got ${change?.status}.`,
      );
      const card = changeCard(ctx, change.id);
      const principal = stepWithText(card, 'Supervising Principal approval');
      const tax = stepWithText(card, 'Tax Operations approval');
      ctx.assert(
        (await principal.count()) === 1 && (await tax.count()) === 1,
        'The change card does not show both the Supervising Principal and Tax Operations steps.',
      );
      const items = await progressSteps(card).allTextContents();
      const principalIndex = items.findIndex((text) =>
        text.includes('Supervising Principal approval'),
      );
      const taxIndex = items.findIndex((text) => text.includes('Tax Operations approval'));
      ctx.assert(
        principalIndex >= 0 && taxIndex > principalIndex,
        'The Supervising Principal step does not come before the Tax Operations step.',
      );
      ctx.assert(
        (await principal.getAttribute('aria-current')) === 'step',
        'The Supervising Principal step is not shown as the current approval step.',
      );
    },
  },
  {
    patterns: [
      'a client whose mailing address is in New Jersey with an out-of-state change waiting for approval',
    ],
    run: async (ctx) => {
      const change = await createPendingPrincipal(ctx);
      ctx.e2eChangeId = change.id;
      await setRole(ctx, 'ADVISOR');
    },
  },
  {
    patterns: ["the client's details are shown"],
    run: async (ctx) => {
      const clientId = await resolveClientId(ctx);
      await openClient(ctx, clientId);
      const view = await getClientView(ctx, clientId);
      await ctx.page
        .getByRole('heading', { level: 1, name: view.client.name })
        .waitFor({ state: 'visible' });
    },
  },
  {
    patterns: ["the client's mailing address is still the New Jersey address"],
    run: async (ctx) => {
      const { view, change } = await latestChange(ctx);
      const effective = view.client.effectiveAddress;
      ctx.assert(
        String(effective.state).toUpperCase() === 'NJ',
        `The client's mailing address is ${effective.state}, not New Jersey.`,
      );
      ctx.assert(
        change?.status !== 'EFFECTIVE',
        'The out-of-state change became effective before both approvals.',
      );
      const shown = await ctx.page.getByTestId('effective-address').innerText();
      ctx.assert(
        shown.includes(effective.line1) && shown.includes('NJ'),
        `The client page does not show the New Jersey address; it shows "${shown}".`,
      );
    },
  },
  {
    patterns: ['the current address stays in effect until both approvals have been given'],
    run: async (ctx) => {
      const section = ctx.page.locator('section[aria-label="Mailing address"]');
      await section.waitFor({ state: 'visible' });
      const text = await section.innerText();
      ctx.assert(
        /stays in effect/i.test(text) && /both approvals/i.test(text),
        `The mailing address section does not state that the current address stays in effect until both approvals: "${text}"`,
      );
    },
  },
  {
    patterns: ['an out-of-state change is waiting for the Supervising Principal'],
    run: async (ctx) => {
      const change = await createPendingPrincipal(ctx);
      ctx.e2eChangeId = change.id;
    },
  },
  {
    patterns: ['a Supervising Principal approves it'],
    run: async (ctx) => {
      const change = await approveLatestOnClientPage(ctx, 'SUPERVISING_PRINCIPAL');
      ctx.e2eChangeId = change.id;
    },
  },
  {
    patterns: ['the approval is recorded'],
    run: async (ctx) => {
      const { change } = await latestChange(ctx);
      const approval = change.history.find(
        (event) => event.action === 'Approved' && event.role === 'SUPERVISING_PRINCIPAL',
      );
      ctx.assert(
        approval,
        'The Supervising Principal approval is not recorded in the change history.',
      );
      ctx.assert(
        approval.actor === USERS.SUPERVISING_PRINCIPAL.name,
        `The recorded approver is ${approval.actor}, not the acting Supervising Principal.`,
      );
      const card = changeCard(ctx, change.id);
      const history = card.locator('section[aria-label="History"]');
      ctx.assert(
        /Approved/i.test(await history.innerText()),
        'The change card history does not show the approval.',
      );
    },
  },
  {
    patterns: ['the change moves on to wait for Tax Operations'],
    run: async (ctx) => {
      const { change } = await latestChange(ctx);
      ctx.assert(
        change?.status === 'PENDING_TAX_OPERATIONS_APPROVAL',
        `Expected the change to wait for Tax Operations, got ${change?.status}.`,
      );
    },
  },
  {
    patterns: ['Tax Operations approval is shown as the outstanding step'],
    run: async (ctx) => {
      const { change } = await latestChange(ctx);
      const card = changeCard(ctx, change.id);
      await card.waitFor({ state: 'visible' });
      const tax = stepWithText(card, 'Tax Operations approval');
      ctx.assert(
        (await tax.count()) === 1,
        'The change card does not show a Tax Operations approval step.',
      );
      ctx.assert(
        (await tax.getAttribute('aria-current')) === 'step',
        'Tax Operations approval is not shown as the outstanding approval step.',
      );
    },
  },
  {
    patterns: ["the client's mailing address is not yet the proposed address"],
    run: async (ctx) => {
      const { view, change } = await latestChange(ctx);
      const effective = view.client.effectiveAddress;
      const proposed = change.proposedAddress;
      ctx.assert(
        effective.state !== proposed.state ||
          effective.line1 !== proposed.line1 ||
          effective.city !== proposed.city ||
          effective.postalCode !== proposed.postalCode,
        'The proposed address is already the client’s effective mailing address.',
      );
      const shown = await ctx.page.getByTestId('effective-address').innerText();
      ctx.assert(
        !shown.includes(proposed.line1) && !shown.includes(proposed.postalCode),
        `The client page shows the proposed address as effective: "${shown}"`,
      );
    },
  },
  {
    patterns: ['an out-of-state change is waiting for Tax Operations'],
    run: async (ctx) => {
      const change = await createPendingTaxOperations(ctx);
      ctx.e2eChangeId = change.id;
    },
  },
  {
    patterns: [
      'an out-of-state change that the Supervising Principal has already approved is waiting for Tax Operations',
    ],
    run: async (ctx) => {
      const change = await createPendingTaxOperations(ctx);
      ctx.e2eChangeId = change.id;
    },
  },
  {
    patterns: ['a Tax Operations user approves it'],
    run: async (ctx) => {
      const change = await approveLatestOnClientPage(ctx, 'TAX_OPERATIONS');
      ctx.e2eChangeId = change.id;
    },
  },
  {
    patterns: ["the client's effective mailing address becomes the proposed address"],
    run: async (ctx) => {
      const { view, change } = await latestChange(ctx);
      const effective = view.client.effectiveAddress;
      const proposed = change.proposedAddress;
      ctx.assert(
        effective.line1 === proposed.line1 &&
          effective.city === proposed.city &&
          effective.state === proposed.state &&
          effective.postalCode === proposed.postalCode,
        `The effective address ${JSON.stringify(
          effective,
        )} is not the proposed address ${JSON.stringify(proposed)}.`,
      );
      const shown = await ctx.page.getByTestId('effective-address').innerText();
      ctx.assert(
        shown.includes(proposed.line1) &&
          shown.includes(proposed.city) &&
          shown.includes(proposed.state) &&
          shown.includes(proposed.postalCode),
        `The client page does not show the proposed address as effective: "${shown}"`,
      );
    },
  },
  {
    patterns: ['the change is shown as complete'],
    run: async (ctx) => {
      const { change } = await latestChange(ctx);
      ctx.assert(
        change.status === 'EFFECTIVE',
        `Expected the change to be complete, got ${change.status}.`,
      );
      const card = changeCard(ctx, change.id);
      await card.waitFor({ state: 'visible' });
      ctx.assert(
        /effective/i.test(await card.innerText()),
        'The change card does not show the change as complete.',
      );
      const inEffect = stepWithText(card, 'In effect');
      ctx.assert(
        (await inEffect.count()) === 1,
        'The change card does not show the In effect step as complete.',
      );
    },
  },
  {
    patterns: [
      'an out-of-state change has been approved by the Supervising Principal and then by Tax Operations',
    ],
    run: async (ctx) => {
      const change = await createEffectiveOutOfStateChange(ctx);
      ctx.e2eChangeId = change.id;
    },
  },
  {
    patterns: ["the change's history is read"],
    run: async (ctx) => {
      const clientId = await resolveClientId(ctx);
      await openClient(ctx, clientId);
      const { change } = await latestChange(ctx);
      const card = changeCard(ctx, change.id);
      await card.locator('section[aria-label="History"]').waitFor({ state: 'visible' });
      ctx.e2eChangeId = change.id;
    },
  },
  {
    patterns: ['the Supervising Principal approval comes before the Tax Operations approval'],
    run: async (ctx) => {
      const { change } = await latestChange(ctx);
      const card = changeCard(ctx, change.id);
      const history = card.locator('section[aria-label="History"]');
      const items = await history.locator('ol.timeline > li').allTextContents();
      const principalIndex = items.findIndex(
        (text) =>
          text.includes(USERS.SUPERVISING_PRINCIPAL.name) && text.includes('Supervising Principal'),
      );
      const taxIndex = items.findIndex(
        (text) => text.includes(USERS.TAX_OPERATIONS.name) && text.includes('Tax Operations'),
      );
      ctx.assert(principalIndex >= 0, 'The history has no Supervising Principal approval entry.');
      ctx.assert(taxIndex >= 0, 'The history has no Tax Operations approval entry.');
      ctx.assert(
        principalIndex < taxIndex,
        'The Tax Operations approval appears before the Supervising Principal approval in the history.',
      );
    },
  },
  {
    patterns: ["each approval shows the approver's name, their role and the time"],
    run: async (ctx) => {
      const { change } = await latestChange(ctx);
      const card = changeCard(ctx, change.id);
      const history = card.locator('section[aria-label="History"]');
      const timeline = history.locator('ol.timeline > li');

      const principalApproval = change.history.find(
        (event) => event.action === 'Approved' && event.role === 'SUPERVISING_PRINCIPAL',
      );
      const taxApproval = change.history.find(
        (event) => event.action === 'Approved' && event.role === 'TAX_OPERATIONS',
      );
      ctx.assert(principalApproval, 'The change history has no Supervising Principal approval.');
      ctx.assert(taxApproval, 'The change history has no Tax Operations approval.');

      const checks = [
        {
          event: principalApproval,
          item: timeline.filter({ hasText: principalApproval.actor }),
          role: 'Supervising Principal',
        },
        {
          event: taxApproval,
          item: timeline.filter({ hasText: taxApproval.actor }),
          role: 'Tax Operations',
        },
      ];

      for (const check of checks) {
        ctx.assert(
          (await check.item.count()) === 1,
          `The history does not show the ${check.role} approval by ${check.event.actor}.`,
        );
        const text = await check.item.innerText();
        ctx.assert(
          text.includes(check.event.actor) && text.includes(check.role),
          `The ${check.role} approval entry does not show the approver's name and role: "${text}"`,
        );
        const time = check.item.locator('time');
        ctx.assert((await time.count()) === 1, `The ${check.role} approval entry has no time.`);
        const iso = await time.getAttribute('datetime');
        ctx.assert(
          iso === check.event.at,
          `The ${check.role} approval time does not match the recorded time.`,
        );
        ctx.assert(
          (await time.innerText()).trim().length > 0,
          `The ${check.role} approval time is not displayed.`,
        );
      }
    },
  },
  {
    patterns: ['the earlier history entries are unchanged'],
    run: async (ctx) => {
      const { change } = await latestChange(ctx);
      const requested = change.history[0];
      const sent = change.history[1];
      ctx.assert(
        requested?.action === 'Address change requested' &&
          requested.actor === USERS.ADVISOR.name &&
          requested.role === 'ADVISOR',
        'The original address change request is no longer the first history entry.',
      );
      ctx.assert(
        sent?.action === 'Sent for approval' && sent.role === 'SYSTEM',
        'The original "Sent for approval" history entry is missing or changed.',
      );

      const card = changeCard(ctx, change.id);
      const items = await card
        .locator('section[aria-label="History"] ol.timeline > li')
        .allTextContents();
      ctx.assert(
        items[0]?.includes('Address change requested') &&
          items[0]?.includes(USERS.ADVISOR.name) &&
          items[0]?.includes('Advisor'),
        'The first history entry no longer shows the original request and its author.',
      );
      ctx.assert(
        items[1]?.includes('Sent for approval'),
        'The second history entry no longer shows the original sent-for-approval event.',
      );
    },
  },
  {
    patterns: ['an Advisor posts an approval for it'],
    run: async (ctx) => {
      await postApprovalForLatest(ctx, USERS.ADVISOR);
    },
  },
  {
    patterns: ['the API refuses the approval'],
    run: async (ctx) => {
      let attempt = ctx.e2eLastApproval || ctx.page.__req1LastApproval;
      if (!attempt) {
        const { change } = await latestChange(ctx);
        const actor =
          change.status === 'PENDING_TAX_OPERATIONS_APPROVAL'
            ? USERS.ADVISOR
            : USERS.TAX_OPERATIONS;
        await postApprovalForLatest(ctx, actor);
        attempt = ctx.e2eLastApproval || ctx.page.__req1LastApproval;
      }
      ctx.assert(attempt, 'No approval request was posted.');
      ctx.assert(
        attempt.response.status >= 400,
        `The API accepted the approval with HTTP ${attempt.response.status}.`,
      );
      ctx.assert(
        Boolean(attempt.response.body?.error),
        'The API did not return an error for the refused approval.',
      );
    },
  },
  {
    patterns: ['the change is still waiting for Tax Operations'],
    run: async (ctx) => {
      const { change } = await latestChange(ctx);
      ctx.assert(
        change.status === 'PENDING_TAX_OPERATIONS_APPROVAL',
        `Expected the change to still wait for Tax Operations, got ${change.status}.`,
      );
    },
  },
  {
    patterns: ['a Tax Operations user posts an approval for it'],
    run: async (ctx) => {
      await postApprovalForLatest(ctx, USERS.TAX_OPERATIONS);
    },
  },
  {
    patterns: ['the change is still waiting for the Supervising Principal'],
    run: async (ctx) => {
      const { change } = await latestChange(ctx);
      ctx.assert(
        change.status === 'PENDING_PRINCIPAL_APPROVAL',
        `Expected the change to still wait for the Supervising Principal, got ${change.status}.`,
      );
    },
  },
  {
    patterns: ['an Advisor views the change card'],
    run: async (ctx) => {
      const change = await createPendingTaxOperations(ctx);
      ctx.e2eChangeId = change.id;
      const clientId = await resolveClientId(ctx);
      await openClient(ctx, clientId, 'ADVISOR');
      await changeCard(ctx, change.id).waitFor({ state: 'visible' });
    },
  },
  {
    patterns: ['there is no approve action on the card'],
    run: async (ctx) => {
      const { change } = await latestChange(ctx);
      const card = changeCard(ctx, change.id);
      await card.waitFor({ state: 'visible' });
      ctx.assert(
        (await card.getByRole('button', { name: 'Approve address change' }).count()) === 0,
        'The card offers an approve action to a role that is not the next approver.',
      );
    },
  },
  {
    patterns: ['the card names Tax Operations as the role that has to approve next'],
    run: async (ctx) => {
      const { change } = await latestChange(ctx);
      const card = changeCard(ctx, change.id);
      await card.waitFor({ state: 'visible' });
      const text = await card.innerText();
      ctx.assert(
        /Tax Operations/i.test(text),
        'The card does not name Tax Operations as the role that has to approve next.',
      );
      const waitingText = /waiting for Tax Operations approval/i.test(text);
      const currentStep = stepWithText(card, 'Tax Operations approval');
      const current =
        (await currentStep.count()) === 1 &&
        (await currentStep.getAttribute('aria-current')) === 'step';
      ctx.assert(
        waitingText || current,
        'The card does not identify Tax Operations as the outstanding approval role.',
      );
    },
  },
  {
    patterns: ['a Tax Operations user views the change card'],
    run: async (ctx) => {
      const change = await createPendingTaxOperations(ctx);
      ctx.e2eChangeId = change.id;
      const clientId = await resolveClientId(ctx);
      await openClient(ctx, clientId, 'TAX_OPERATIONS');
      await changeCard(ctx, change.id).waitFor({ state: 'visible' });
    },
  },
  {
    patterns: ['the approve action is offered'],
    run: async (ctx) => {
      const { change } = await latestChange(ctx);
      const card = changeCard(ctx, change.id);
      const button = card.getByRole('button', { name: 'Approve address change' });
      await button.waitFor({ state: 'visible' });
      ctx.assert(!(await button.isDisabled()), 'The approve action is present but disabled.');
    },
  },
  {
    patterns: [
      'the person who gave the Supervising Principal approval of an out-of-state change is now acting as Tax Operations',
    ],
    run: async (ctx) => {
      const change = await createPendingTaxOperations(ctx);
      const firstApproval = change.history.find(
        (event) => event.action === 'Approved' && event.role === 'SUPERVISING_PRINCIPAL',
      );
      ctx.assert(firstApproval, 'The change has no Supervising Principal approval.');
      ctx.e2eSamePersonActor = { name: firstApproval.actor, role: 'TAX_OPERATIONS' };
      try {
        ctx.page.__req1SamePersonActor = ctx.e2eSamePersonActor;
      } catch {
        // Ignore a read-only page.
      }
      ctx.e2eChangeId = change.id;
    },
  },
  {
    patterns: ['that person posts the Tax Operations approval of the same change'],
    run: async (ctx) => {
      let actor = ctx.e2eSamePersonActor || ctx.page.__req1SamePersonActor;
      if (!actor) {
        const { change } = await latestChange(ctx);
        const firstApproval = change.history.find(
          (event) => event.action === 'Approved' && event.role === 'SUPERVISING_PRINCIPAL',
        );
        if (!firstApproval) throw new Error('The change has no Supervising Principal approval.');
        actor = { name: firstApproval.actor, role: 'TAX_OPERATIONS' };
      }
      try {
        ctx.page.__req1SamePersonActor = actor;
      } catch {
        // Ignore a read-only page.
      }
      await postApprovalForLatest(ctx, actor);
    },
  },
  {
    patterns: ['the system refuses the second approval'],
    run: async (ctx) => {
      let attempt = ctx.e2eLastApproval || ctx.page.__req1LastApproval;
      if (!attempt) {
        const { change } = await latestChange(ctx);
        const firstApproval = change.history.find(
          (event) => event.action === 'Approved' && event.role === 'SUPERVISING_PRINCIPAL',
        );
        if (!firstApproval) throw new Error('The change has no Supervising Principal approval.');
        await postApprovalForLatest(ctx, {
          name: firstApproval.actor,
          role: 'TAX_OPERATIONS',
        });
        attempt = ctx.e2eLastApproval || ctx.page.__req1LastApproval;
      }
      ctx.assert(attempt, 'The second approval was not posted.');
      ctx.assert(
        attempt.response.status >= 400,
        `The system accepted the second approval from the first approver with HTTP ${attempt.response.status}.`,
      );
    },
  },
  {
    patterns: [
      'an out-of-state change was approved by a Supervising Principal and is waiting for Tax Operations',
    ],
    run: async (ctx) => {
      const change = await createPendingTaxOperations(ctx);
      ctx.e2eChangeId = change.id;
    },
  },
  {
    patterns: ['a different person acting as Tax Operations approves it'],
    run: async (ctx) => {
      const change = await approveLatestOnClientPage(ctx, 'TAX_OPERATIONS');
      ctx.e2eChangeId = change.id;
    },
  },
  {
    patterns: ['the approval is accepted'],
    run: async (ctx) => {
      const { view, change } = await latestChange(ctx);
      ctx.assert(
        change.status === 'EFFECTIVE',
        `The Tax Operations approval was not accepted; the change is ${change.status}.`,
      );
      ctx.assert(
        view.client.effectiveAddress.line1 === change.proposedAddress.line1,
        'The accepted approval did not make the proposed address effective.',
      );
      const taxApproval = change.history.find(
        (event) => event.action === 'Approved' && event.role === 'TAX_OPERATIONS',
      );
      ctx.assert(taxApproval, 'The accepted Tax Operations approval is not recorded.');
    },
  },
  {
    patterns: ['a Supervising Principal approves it on the client page'],
    run: async (ctx) => {
      const change = await approveLatestOnClientPage(ctx, 'SUPERVISING_PRINCIPAL');
      ctx.e2eChangeId = change.id;
    },
  },
  {
    patterns: ['the approval is confirmed'],
    run: async (ctx) => {
      const notice = ctx.page
        .locator('.notice')
        .filter({ hasText: /approved/i })
        .first();
      await notice.waitFor({ state: 'visible' });
      ctx.assert(
        /approved/i.test(await notice.innerText()),
        'The page does not confirm the approval.',
      );
    },
  },
  {
    patterns: ['the confirmation states that the change still needs Tax Operations approval'],
    run: async (ctx) => {
      const notice = ctx.page
        .locator('.notice')
        .filter({ hasText: /approved/i })
        .first();
      await notice.waitFor({ state: 'visible' });
      const text = await notice.innerText();
      ctx.assert(
        /Tax Operations/i.test(text) && /(needs?|waiting for).*approval/i.test(text),
        `The confirmation does not state that the change still needs Tax Operations approval: "${text}"`,
      );
    },
  },
  {
    patterns: ['it states that the current address stays in effect until then'],
    run: async (ctx) => {
      const notice = ctx.page
        .locator('.notice')
        .filter({ hasText: /approved/i })
        .first();
      await notice.waitFor({ state: 'visible' });
      const text = await notice.innerText();
      ctx.assert(
        /current address/i.test(text) && /stays? in effect/i.test(text),
        `The confirmation does not state that the current address stays in effect: "${text}"`,
      );
    },
  },
  {
    patterns: ['a Tax Operations user approves it on the client page'],
    run: async (ctx) => {
      const change = await approveLatestOnClientPage(ctx, 'TAX_OPERATIONS');
      ctx.e2eChangeId = change.id;
    },
  },
  {
    patterns: ['the confirmation states that the new address is effective'],
    run: async (ctx) => {
      const notice = ctx.page
        .locator('.notice')
        .filter({ hasText: /approved/i })
        .first();
      await notice.waitFor({ state: 'visible' });
      const text = await notice.innerText();
      ctx.assert(
        /new address/i.test(text) && /effective/i.test(text),
        `The confirmation does not state that the new address is effective: "${text}"`,
      );
    },
  },
  {
    patterns: ['its card is shown'],
    run: async (ctx) => {
      const clientId = await resolveClientId(ctx);
      await openClient(ctx, clientId);
      const { change } = await latestChange(ctx);
      ctx.e2eChangeId = change.id;
      await changeCard(ctx, change.id).waitFor({ state: 'visible' });
    },
  },
  {
    patterns: [
      'the card shows a Supervising Principal approval step and a Tax Operations approval step',
    ],
    run: async (ctx) => {
      const { change } = await latestChange(ctx);
      const card = changeCard(ctx, change.id);
      await card.waitFor({ state: 'visible' });
      ctx.assert(
        (await stepWithText(card, 'Supervising Principal approval').count()) === 1,
        'The card does not show a Supervising Principal approval step.',
      );
      ctx.assert(
        (await stepWithText(card, 'Tax Operations approval').count()) === 1,
        'The card does not show a Tax Operations approval step.',
      );
    },
  },
  {
    patterns: ['the Tax Operations step is shown as the current one'],
    run: async (ctx) => {
      const { change } = await latestChange(ctx);
      const card = changeCard(ctx, change.id);
      const tax = stepWithText(card, 'Tax Operations approval');
      ctx.assert(
        (await tax.getAttribute('aria-current')) === 'step',
        'The Tax Operations step is not shown as the current approval step.',
      );
    },
  },
  {
    patterns: ['the Supervising Principal step shows the name of who approved'],
    run: async (ctx) => {
      const { change } = await latestChange(ctx);
      const approval = change.history.find(
        (event) => event.action === 'Approved' && event.role === 'SUPERVISING_PRINCIPAL',
      );
      ctx.assert(approval, 'The change has no Supervising Principal approval.');
      const step = stepWithText(changeCard(ctx, change.id), 'Supervising Principal approval');
      const text = await step.innerText();
      ctx.assert(
        text.includes(approval.actor),
        `The Supervising Principal step does not show ${approval.actor}: "${text}"`,
      );
    },
  },
  {
    patterns: ['the Tax Operations step shows the name of who approved'],
    run: async (ctx) => {
      const { change } = await latestChange(ctx);
      const approval = change.history.find(
        (event) => event.action === 'Approved' && event.role === 'TAX_OPERATIONS',
      );
      ctx.assert(approval, 'The change has no Tax Operations approval.');
      const step = stepWithText(changeCard(ctx, change.id), 'Tax Operations approval');
      const text = await step.innerText();
      ctx.assert(
        text.includes(approval.actor),
        `The Tax Operations step does not show ${approval.actor}: "${text}"`,
      );
    },
  },
  {
    patterns: [
      'an out-of-state change for a client has been approved by the Supervising Principal and is waiting for Tax Operations',
    ],
    run: async (ctx) => {
      const change = await createPendingTaxOperations(ctx);
      ctx.e2eChangeId = change.id;
      ctx.e2eClientId = change.clientId;
    },
  },
  {
    patterns: ['a user opens the client list'],
    run: async (ctx) => {
      await setRole(ctx, 'ADVISOR');
      await ctx.page.goto(`${baseUrl(ctx)}/clients`);
      await ctx.page.getByRole('heading', { level: 1, name: 'Clients' }).waitFor({
        state: 'visible',
      });
    },
  },
  {
    patterns: ['that client is shown with a change waiting for approval'],
    run: async (ctx) => {
      const clientId = await resolveClientId(ctx);
      const view = await getClientView(ctx, clientId);
      const row = rowForClient(ctx, view.client.name);
      await row.waitFor({ state: 'visible' });
      const text = await row.innerText();
      ctx.assert(
        /awaiting approval/i.test(text),
        `The client row does not show the change as waiting for approval: "${text}"`,
      );
    },
  },
  {
    patterns: [
      'an out-of-state change for a client has been approved by both the Supervising Principal and Tax Operations',
    ],
    run: async (ctx) => {
      const change = await createEffectiveOutOfStateChange(ctx);
      ctx.e2eChangeId = change.id;
      ctx.e2eClientId = change.clientId;
    },
  },
  {
    patterns: ['that client is no longer shown with a waiting change'],
    run: async (ctx) => {
      const clientId = await resolveClientId(ctx);
      const view = await getClientView(ctx, clientId);
      const row = rowForClient(ctx, view.client.name);
      await row.waitFor({ state: 'visible' });
      const text = await row.innerText();
      ctx.assert(
        !/awaiting approval/i.test(text),
        `The client row still shows a change waiting for approval: "${text}"`,
      );
    },
  },
  {
    patterns: ['a Tax Operations user opens the client list'],
    run: async (ctx) => {
      await setRole(ctx, 'TAX_OPERATIONS');
      await ctx.page.goto(`${baseUrl(ctx)}/clients`);
      await ctx.page.getByRole('heading', { level: 1, name: 'Clients' }).waitFor({
        state: 'visible',
      });
    },
  },
  {
    patterns: ['the list indicates that the waiting change needs the acting user'],
    run: async (ctx) => {
      const summary = ctx.page.locator('dl.summary');
      await summary.waitFor({ state: 'visible' });
      const text = await summary.innerText();
      ctx.assert(
        /address changes to approve/i.test(text),
        'The client list has no address changes to approve summary.',
      );
      ctx.assert(
        /(waiting for|needs) you/i.test(text),
        `The client list does not indicate that the waiting change needs the acting Tax Operations user: "${text}"`,
      );
    },
  },
  {
    patterns: ['an Advisor opens the client list'],
    run: async (ctx) => {
      await setRole(ctx, 'ADVISOR');
      await ctx.page.goto(`${baseUrl(ctx)}/clients`);
      await ctx.page.getByRole('heading', { level: 1, name: 'Clients' }).waitFor({
        state: 'visible',
      });
    },
  },
  {
    patterns: ['the list indicates that the waiting change does not need the acting user'],
    run: async (ctx) => {
      const summary = ctx.page.locator('dl.summary');
      await summary.waitFor({ state: 'visible' });
      const text = await summary.innerText();
      ctx.assert(
        /address changes to approve/i.test(text),
        'The client list has no address changes to approve summary.',
      );
      ctx.assert(
        !/(waiting for|needs) you/i.test(text),
        `The client list says the waiting change needs the acting Advisor: "${text}"`,
      );
      ctx.assert(
        /Tax Operations/i.test(text),
        `The client list does not name Tax Operations as the role the change waits for: "${text}"`,
      );
    },
  },
  {
    patterns: ['the app is open on any page'],
    run: async (ctx) => {
      await setRole(ctx, 'ADVISOR');
      await ctx.page.goto(`${baseUrl(ctx)}/clients`);
      await ctx.page.getByLabel('Acting as').waitFor({ state: 'visible' });
    },
  },
  {
    patterns: ['the user looks at the Acting as picker in the top bar'],
    run: async (ctx) => {
      await ctx.page.getByLabel('Acting as').waitFor({ state: 'visible' });
    },
  },
  {
    patterns: ['Tax Operations is offered alongside Advisor, Supervising Principal and Operations'],
    run: async (ctx) => {
      const picker = ctx.page.getByLabel('Acting as');
      const options = (await picker.locator('option').allTextContents()).map((text) => text.trim());
      for (const role of ['Advisor', 'Supervising Principal', 'Tax Operations', 'Operations']) {
        ctx.assert(
          options.includes(role),
          `The Acting as picker does not offer ${role}; it offers ${options.join(', ')}.`,
        );
      }
    },
  },
  {
    patterns: ['the user is acting as Advisor'],
    run: async (ctx) => {
      await setRole(ctx, 'ADVISOR');
      await ctx.page.goto(`${baseUrl(ctx)}/clients`);
      const picker = ctx.page.getByLabel('Acting as');
      await picker.waitFor({ state: 'visible' });
      ctx.assert((await picker.inputValue()) === 'ADVISOR', 'The user is not acting as Advisor.');
    },
  },
  {
    patterns: ['the user picks Tax Operations in the Acting as picker'],
    run: async (ctx) => {
      const picker = ctx.page.getByLabel('Acting as');
      await picker.selectOption('TAX_OPERATIONS');
      await ctx.page
        .waitForFunction(
          () => window.localStorage.getItem('advisor-workstation.role') === 'TAX_OPERATIONS',
        )
        .catch(() => undefined);
    },
  },
  {
    patterns: ['the acting user becomes a Tax Operations user'],
    run: async (ctx) => {
      const picker = ctx.page.getByLabel('Acting as');
      ctx.assert(
        (await picker.inputValue()) === 'TAX_OPERATIONS',
        'The Acting as picker does not show Tax Operations as the selected role.',
      );
      const chip = ctx.page.locator('.user-name');
      await chip.waitFor({ state: 'visible' });
      ctx.assert(
        (await chip.innerText()).trim() === USERS.TAX_OPERATIONS.name,
        `The acting user is not the Tax Operations user; the top bar shows "${await chip.innerText()}".`,
      );
    },
  },
];
