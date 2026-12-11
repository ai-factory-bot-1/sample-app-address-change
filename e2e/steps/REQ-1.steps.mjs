/* eslint-disable -- generated code */
const ROLES = {
  Advisor: { key: 'ADVISOR', name: 'Alex Morgan' },
  'Supervising Principal': { key: 'SUPERVISING_PRINCIPAL', name: 'Priya Shah' },
  Operations: { key: 'OPERATIONS', name: 'Sam Rivera' },
  'Tax Operations': { key: 'TAX_OPERATIONS', name: 'Tara Nguyen' },
};
const actorOf = (label) => ({ name: ROLES[label].name, role: ROLES[label].key });
const NEW_ADDRESS = { line1: '10 Broadway', city: 'New York', state: 'NY', postalCode: '10004' };
const STORAGE_KEY = 'advisor-workstation.role';

async function api(ctx, method, path, body) {
  const url = ctx.baseUrl + path;
  const opts = body === undefined ? {} : { data: body };
  const res =
    method === 'GET' ? await ctx.page.request.get(url) : await ctx.page.request.post(url, opts);
  let json = null;
  try {
    json = await res.json();
  } catch {
    /* no body */
  }
  return { status: res.status(), body: json };
}

async function setStoredRole(ctx, label) {
  ctx.role = label;
  await ctx.page.goto(ctx.baseUrl + '/clients');
  await ctx.page.evaluate(
    ([k, v]) => window.localStorage.setItem(k, v),
    [STORAGE_KEY, ROLES[label].key],
  );
}

async function visit(ctx, path, label) {
  await setStoredRole(ctx, label);
  await ctx.page.goto(ctx.baseUrl + path);
}

async function snapshot(ctx) {
  const list = await api(ctx, 'GET', '/api/clients');
  const views = [];
  for (const c of list.body.clients)
    views.push((await api(ctx, 'GET', '/api/clients/' + c.id)).body);
  return JSON.stringify([list.body, views]);
}

// Creates a state-changing address change for a client, at the given stage.
async function createChange(ctx, stage, clientId = 'C-1001') {
  ctx.clientId = clientId;
  const before = (await api(ctx, 'GET', '/api/clients/' + clientId)).body;
  ctx.originalAddress = before.client.effectiveAddress;
  const proposed = await api(ctx, 'POST', `/api/clients/${clientId}/address-changes`, {
    actor: actorOf('Advisor'),
    proposedAddress: NEW_ADDRESS,
  });
  ctx.assert(proposed.status === 201, 'Could not propose change: ' + JSON.stringify(proposed.body));
  ctx.changeId = proposed.body.addressChanges[0].id;
  ctx.stage = stage;
  if (stage !== 'principal') {
    const r = await api(ctx, 'POST', `/api/address-changes/${ctx.changeId}/approve`, {
      actor: actorOf('Supervising Principal'),
    });
    ctx.assert(r.status === 200, 'Principal approval failed: ' + JSON.stringify(r.body));
  }
  if (stage === 'complete') {
    const r = await api(ctx, 'POST', `/api/address-changes/${ctx.changeId}/approve`, {
      actor: actorOf('Tax Operations'),
    });
    ctx.assert(r.status === 200, 'Tax approval failed: ' + JSON.stringify(r.body));
  }
}

const fmt = (a) => `${a.line1}, ${a.city}, ${a.state} ${a.postalCode}`;
const card = (ctx) => ctx.page.getByRole('article', { name: `Address change ${ctx.changeId}` });
const picker = (ctx) => ctx.page.locator('#acting-as');

async function openCard(ctx, role) {
  await visit(ctx, '/clients/' + ctx.clientId, role);
  await card(ctx).waitFor();
}

async function approveViaUi(ctx, role) {
  await openCard(ctx, role);
  await card(ctx)
    .getByRole('button', { name: /approve address change/i })
    .click();
  await ctx.page.locator('.notice').first().waitFor();
}

async function openClientList(ctx, role) {
  await visit(ctx, '/clients', role);
  await ctx.page.getByRole('heading', { name: 'Clients', level: 1 }).waitFor();
  await ctx.page.locator('table tbody tr').first().waitFor();
}

const row = (ctx) => ctx.page.locator('table tbody tr', { hasText: ctx.clientId });
const stat = (ctx, label) => ctx.page.locator('.stat', { hasText: label });

export default [
  {
    patterns: ['a person is using the application'],
    run: async (ctx) => {
      await ctx.page.goto(ctx.baseUrl + '/clients');
      await picker(ctx).waitFor();
    },
  },
  {
    patterns: ['they look at the Acting as picker in the top bar'],
    run: async (ctx) => {
      await picker(ctx).waitFor();
      ctx.options = (await picker(ctx).locator('option').allTextContents()).map((s) => s.trim());
    },
  },
  {
    patterns: ['the picker offers Advisor, Supervising Principal, Operations and Tax Operations'],
    run: async (ctx) => {
      for (const label of Object.keys(ROLES)) {
        ctx.assert(
          ctx.options.includes(label),
          `Picker is missing ${label}; has ${ctx.options.join(', ')}`,
        );
      }
    },
  },
  {
    patterns: ['Tax Operations is listed beside the other three roles'],
    run: async (ctx) => {
      ctx.assert(ctx.options.length === 4, `Expected 4 roles, got ${ctx.options.length}`);
      ctx.assert(ctx.options.includes('Tax Operations'), 'Tax Operations not listed');
    },
  },
  {
    patterns: ['they choose Tax Operations in the Acting as picker'],
    run: async (ctx) => {
      await picker(ctx).selectOption({ label: 'Tax Operations' });
    },
  },
  {
    patterns: ["the top bar shows Tax Operations' own named person with their initials"],
    run: async (ctx) => {
      const chip = ctx.page.locator('.topbar .user-chip');
      const text = (await chip.textContent()).replace(/\s+/g, '');
      ctx.assert(
        text.includes('Tara Nguyen'.replace(/\s+/g, '')),
        `Top bar shows "${text}", not Tax Operations' person`,
      );
      ctx.assert(text.includes('TN'), `Top bar does not show initials TN: "${text}"`);
    },
  },
  {
    patterns: ['each of the four roles maps to one fixed person'],
    run: async (ctx) => {
      const seen = {};
      for (let pass = 0; pass < 2; pass++) {
        for (const label of Object.keys(ROLES)) {
          await picker(ctx).selectOption({ label });
          const name = (await ctx.page.locator('.topbar .user-name').textContent()).trim();
          if (seen[label])
            ctx.assert(seen[label] === name, `${label} changed person: ${seen[label]} vs ${name}`);
          seen[label] = name;
        }
      }
      ctx.assert(
        new Set(Object.values(seen)).size === 4,
        'Roles do not map to four different people: ' + JSON.stringify(seen),
      );
    },
  },
  {
    patterns: ['Tax Operations is saved in the browser'],
    run: async (ctx) => {
      await setStoredRole(ctx, 'Tax Operations');
    },
  },
  {
    patterns: ['the person opens the application again'],
    run: async (ctx) => {
      await ctx.page.goto(ctx.baseUrl + '/clients');
      await picker(ctx).waitFor();
    },
  },
  {
    patterns: ['the application starts with Tax Operations selected'],
    run: async (ctx) => {
      const value = await picker(ctx).inputValue();
      ctx.assert(value === 'TAX_OPERATIONS', `Picker starts with ${value}`);
      const name = (await ctx.page.locator('.topbar .user-name').textContent()).trim();
      ctx.assert(name === 'Tara Nguyen', `Top bar shows ${name}`);
    },
  },
  {
    patterns: ['a person is acting as Advisor'],
    run: async (ctx) => {
      await setStoredRole(ctx, 'Advisor');
      await ctx.page.goto(ctx.baseUrl + '/clients');
      await picker(ctx).waitFor();
    },
  },
  {
    patterns: ['they switch to Tax Operations in the Acting as picker'],
    run: async (ctx) => {
      await ctx.page.evaluate(() => {
        window.__noReload = true;
      });
      await picker(ctx).selectOption({ label: 'Tax Operations' });
    },
  },
  {
    patterns: ['the new role takes effect at once without a reload'],
    run: async (ctx) => {
      const kept = await ctx.page.evaluate(() => window.__noReload === true);
      ctx.assert(kept, 'The page reloaded when the role changed');
      ctx.assert((await picker(ctx).inputValue()) === 'TAX_OPERATIONS', 'Picker did not change');
      await ctx.page.getByText('Tara Nguyen').first().waitFor({ timeout: 2000 });
    },
  },
  {
    patterns: ['every page reads the new role'],
    run: async (ctx) => {
      const check = async (where) => {
        ctx.assert(
          (await picker(ctx).inputValue()) === 'TAX_OPERATIONS',
          `Picker not Tax Operations on ${where}`,
        );
        const name = (await ctx.page.locator('.topbar .user-name').textContent()).trim();
        ctx.assert(name === 'Tara Nguyen', `Top bar shows ${name} on ${where}`);
      };
      await check('clients');
      await ctx.page.getByRole('link', { name: 'Account opening' }).click();
      await ctx.page.waitForURL(/applications/);
      await check('applications');
      await ctx.page
        .getByRole('link', { name: /Ethan Brooks/ })
        .first()
        .click();
      await ctx.page.waitForURL(/applications\/APP-1/);
      await check('application page');
      const locked = await ctx.page.locator('.locked').first().textContent();
      ctx.assert(
        /operations/i.test(locked),
        'Application page does not treat the person as a non-Operations role',
      );
    },
  },
  {
    patterns: ['they propose a new mailing address for a client'],
    run: async (ctx) => {
      ctx.clientId = 'C-1001';
      await visit(ctx, '/clients/C-1001', 'Advisor');
      await ctx.page.locator('#new-address-line1').fill(NEW_ADDRESS.line1);
      await ctx.page.locator('#new-address-city').fill(NEW_ADDRESS.city);
      await ctx.page.locator('#new-address-state').selectOption(NEW_ADDRESS.state);
      await ctx.page.locator('#new-address-postalCode').fill(NEW_ADDRESS.postalCode);
      await ctx.page.getByRole('button', { name: 'Submit address change' }).click();
      await ctx.page.locator('.notice').first().waitFor();
    },
  },
  {
    patterns: ['the proposal is accepted as before'],
    run: async (ctx) => {
      const notice = await ctx.page.locator('.notice').first().textContent();
      ctx.assert(!/error|could not/i.test(notice), 'Proposal showed a problem: ' + notice);
      const view = (await api(ctx, 'GET', '/api/clients/C-1001')).body;
      ctx.assert(view.addressChanges.length === 1, 'No address change was recorded');
      ctx.assert(
        view.addressChanges[0].status === 'PENDING_PRINCIPAL_APPROVAL',
        'Change is not waiting for Supervising Principal approval',
      );
    },
  },
  {
    patterns: [
      'a move to another state is waiting for Supervising Principal approval',
      'a client has a change waiting for Supervising Principal approval',
    ],
    run: async (ctx) => createChange(ctx, 'principal'),
  },
  {
    patterns: ['a person acting as Supervising Principal approves it'],
    run: async (ctx) => approveViaUi(ctx, 'Supervising Principal'),
  },
  {
    patterns: ['the first approval is accepted as before'],
    run: async (ctx) => {
      const notice = await ctx.page.locator('.notice').first().textContent();
      ctx.assert(/approved/i.test(notice), 'No approval confirmation: ' + notice);
      const view = (await api(ctx, 'GET', '/api/clients/' + ctx.clientId)).body;
      const change = view.addressChanges.find((c) => c.id === ctx.changeId);
      ctx.assert(
        change.history.some((e) => e.action === 'Approved' && e.role === 'SUPERVISING_PRINCIPAL'),
        'Principal approval not recorded',
      );
    },
  },
  {
    patterns: ['an account application is waiting for approval'],
    run: async (ctx) => {
      ctx.appId = 'APP-1';
      const r = await api(ctx, 'GET', '/api/applications/APP-1');
      ctx.assert(r.body.application.status === 'SUBMITTED', 'Seed application is not waiting');
    },
  },
  {
    patterns: ['a person acting as Operations approves it'],
    run: async (ctx) => {
      await visit(ctx, '/applications/' + ctx.appId, 'Operations');
      await ctx.page.getByRole('button', { name: /approve and open account/i }).click();
      await ctx.page.locator('.notice').first().waitFor();
    },
  },
  {
    patterns: ['the application approval is accepted as before'],
    run: async (ctx) => {
      const notice = await ctx.page.locator('.notice').first().textContent();
      ctx.assert(/open/i.test(notice), 'No account-opened confirmation: ' + notice);
      const r = await api(ctx, 'GET', '/api/applications/' + ctx.appId);
      ctx.assert(r.body.application.status === 'APPROVED', 'Application is not approved');
    },
  },
  {
    patterns: ['the change moves to a second stage waiting for Tax Operations approval'],
    run: async (ctx) => {
      const current = card(ctx).locator('.step[aria-current="step"]');
      const text = await current.textContent();
      ctx.assert(
        /tax operations/i.test(text),
        'Current step is not Tax Operations approval: ' + text,
      );
      const view = (await api(ctx, 'GET', '/api/clients/' + ctx.clientId)).body;
      ctx.assert(
        view.addressChanges[0].status === 'PENDING_TAX_APPROVAL',
        'Status is ' + view.addressChanges[0].status,
      );
    },
  },
  {
    patterns: ["the client's mailing address stays the same"],
    run: async (ctx) => {
      const shown = (await ctx.page.getByTestId('effective-address').textContent()).trim();
      ctx.assert(
        shown === fmt(ctx.originalAddress),
        `Mailing address shows "${shown}", expected "${fmt(ctx.originalAddress)}"`,
      );
      const view = (await api(ctx, 'GET', '/api/clients/' + ctx.clientId)).body;
      ctx.assert(
        fmt(view.client.effectiveAddress) === fmt(ctx.originalAddress),
        'Stored mailing address changed',
      );
    },
  },
  {
    patterns: ['a move to another state has just been approved by a Supervising Principal'],
    run: async (ctx) => createChange(ctx, 'tax'),
  },
  {
    patterns: ['the history of the change is read'],
    run: async (ctx) => {
      await openCard(ctx, ctx.role || 'Advisor');
      ctx.history = card(ctx).getByRole('region', { name: 'History' });
      await ctx.history.waitFor();
    },
  },
  {
    patterns: [
      "the history records the Supervising Principal's approval with that person's name, role and time",
    ],
    run: async (ctx) => {
      const entry = ctx.history
        .locator('li', { hasText: 'Approved' })
        .filter({ hasText: 'Supervising Principal' })
        .first();
      const text = (await entry.textContent()) || '';
      ctx.assert(text.includes('Priya Shah'), 'Approver name missing: ' + text);
      ctx.assert(/Supervising Principal/.test(text), 'Role missing');
      ctx.assert(
        (await entry.locator('time').count()) === 1 &&
          /\d/.test(await entry.locator('time').textContent()),
        'Time missing',
      );
    },
  },
  {
    patterns: ['the history does not record the new address as effective'],
    run: async (ctx) => {
      const n = await ctx.history.getByText(/address effective/i).count();
      ctx.assert(n === 0, 'History records the address as effective');
    },
  },
  {
    patterns: ['the confirmation says the change now waits for Tax Operations approval'],
    run: async (ctx) => {
      const text = await ctx.page.locator('.notice').first().textContent();
      ctx.assert(/tax operations/i.test(text) && /wait/i.test(text), 'Confirmation: ' + text);
    },
  },
  {
    patterns: ['the confirmation does not say the new address is effective'],
    run: async (ctx) => {
      const text = await ctx.page.locator('.notice').first().textContent();
      ctx.assert(
        !/address is effective|now effective|is in effect/i.test(text),
        'Confirmation says effective: ' + text,
      );
    },
  },
  {
    patterns: [
      'a client has a change waiting for Tax Operations approval',
      'a move to another state is waiting for Tax Operations approval',
      'a change is waiting for Tax Operations approval',
    ],
    run: async (ctx) => createChange(ctx, 'tax'),
  },
  {
    patterns: ['an Advisor proposes another change for that client'],
    run: async (ctx) => {
      ctx.before = await snapshot(ctx);
      ctx.response = await api(ctx, 'POST', `/api/clients/${ctx.clientId}/address-changes`, {
        actor: actorOf('Advisor'),
        proposedAddress: { line1: '5 Oak Lane', city: 'Boston', state: 'MA', postalCode: '02108' },
      });
    },
  },
  {
    patterns: ['the new change is refused'],
    run: async (ctx) => {
      ctx.assert(
        ctx.response.status >= 400 && ctx.response.status < 500,
        'Not refused, status ' + ctx.response.status,
      );
      ctx.assert(ctx.response.body?.error?.message, 'No refusal message');
    },
  },
  {
    patterns: ['nothing changes'],
    run: async (ctx) => {
      ctx.assert(ctx.before !== undefined, 'No snapshot taken');
      ctx.assert((await snapshot(ctx)) === ctx.before, 'Data changed');
    },
  },
  {
    patterns: ['the steps of the change are shown'],
    run: async (ctx) => {
      await openCard(
        ctx,
        ctx.stage === 'principal'
          ? 'Supervising Principal'
          : ctx.stage === 'tax'
            ? 'Advisor'
            : 'Advisor',
      );
      ctx.steps = card(ctx).getByRole('list', { name: 'Progress' });
      await ctx.steps.waitFor();
    },
  },
  {
    patterns: [
      'the steps show Principal approval, then Tax Operations approval, after the request',
    ],
    run: async (ctx) => {
      const labels = await ctx.steps.locator('.step-label').allTextContents();
      const req = labels.findIndex((l) => /request/i.test(l));
      const p = labels.findIndex((l) => /principal approval/i.test(l));
      const t = labels.findIndex((l) => /tax operations approval/i.test(l));
      ctx.assert(req >= 0 && p > req && t > p, 'Step order is ' + labels.join(' > '));
    },
  },
  {
    patterns: ['Principal approval is the current step, captioned for the person who has to act'],
    run: async (ctx) => {
      const current = ctx.steps.locator('.step[aria-current="step"]');
      ctx.assert((await current.count()) === 1, 'Expected one current step');
      const label = await current.locator('.step-label').textContent();
      ctx.assert(/principal approval/i.test(label), 'Current step is ' + label);
      const caption = (await current.locator('.step-caption').textContent()) || '';
      ctx.assert(
        /you|supervising principal/i.test(caption),
        'Caption not for the person who acts: ' + caption,
      );
    },
  },
  {
    patterns: ['Principal approval is done and Tax Operations approval is the current step'],
    run: async (ctx) => {
      const p = ctx.steps.locator('.step', { hasText: 'Principal approval' });
      ctx.assert(/is-done/.test(await p.getAttribute('class')), 'Principal approval is not done');
      const current = ctx.steps.locator('.step[aria-current="step"]');
      ctx.assert(
        /tax operations approval/i.test(await current.locator('.step-label').textContent()),
        'Tax Operations approval is not current',
      );
    },
  },
  {
    patterns: ['the current step is captioned for the person who has to act or for who is waiting'],
    run: async (ctx) => {
      const caption =
        (await ctx.steps.locator('.step[aria-current="step"] .step-caption').textContent()) || '';
      ctx.assert(/tax operations|you/i.test(caption), 'Caption: ' + caption);
    },
  },
  {
    patterns: ['the client list is loaded'],
    run: async (ctx) => {
      ctx.list = (await api(ctx, 'GET', '/api/clients')).body;
      await openClientList(ctx, 'Advisor');
    },
  },
  {
    patterns: ["that client carries the change's waiting status"],
    run: async (ctx) => {
      const c = ctx.list.clients.find((x) => x.id === ctx.clientId);
      const expected = ctx.stage === 'tax' ? 'PENDING_TAX_APPROVAL' : 'PENDING_PRINCIPAL_APPROVAL';
      ctx.assert(
        c && c.pendingChangeStatus === expected,
        `Client status is ${c && c.pendingChangeStatus}, expected ${expected}`,
      );
    },
  },
  {
    patterns: ['the client list is shown'],
    run: async (ctx) => openClientList(ctx, 'Advisor'),
  },
  {
    patterns: ['the Address change column shows Tax Operations approval is still needed'],
    run: async (ctx) => {
      const text = await row(ctx).locator('td').nth(4).textContent();
      ctx.assert(/tax operations/i.test(text), 'Address change column: ' + text);
    },
  },
  {
    patterns: ['the Address change column shows Supervising Principal approval is still needed'],
    run: async (ctx) => {
      const text = await row(ctx).locator('td').nth(4).textContent();
      ctx.assert(/supervising principal/i.test(text), 'Address change column: ' + text);
    },
  },
  {
    patterns: ['changes are waiting at both approval stages'],
    run: async (ctx) => {
      await createChange(ctx, 'principal', 'C-1001');
      await createChange(ctx, 'tax', 'C-1003');
      ctx.expectedCount = 2;
    },
  },
  {
    patterns: ['the Address changes to approve figure counts changes waiting at either stage'],
    run: async (ctx) => {
      const figure = (
        await stat(ctx, 'Address changes to approve').locator('.figure').textContent()
      ).trim();
      ctx.assert(figure === '2', `Figure shows ${figure}, expected 2`);
    },
  },
  {
    patterns: ['a person acting as Tax Operations views the client list'],
    run: async (ctx) => openClientList(ctx, 'Tax Operations'),
  },
  {
    patterns: ['the note reads that it is waiting for them'],
    run: async (ctx) => {
      const note = await stat(ctx, 'Address changes to approve')
        .locator('.stat-note')
        .textContent();
      ctx.assert(/waiting for you/i.test(note), 'Note: ' + note);
    },
  },
  {
    patterns: ['a person acting as Advisor views the client list'],
    run: async (ctx) => openClientList(ctx, 'Advisor'),
  },
  {
    patterns: ['the note names Tax Operations as the role that holds the approval'],
    run: async (ctx) => {
      const note = await stat(ctx, 'Address changes to approve')
        .locator('.stat-note')
        .textContent();
      ctx.assert(/tax operations/i.test(note), 'Note: ' + note);
    },
  },
  {
    patterns: ['a person acting as Advisor tries to give the second approval'],
    run: async (ctx) => {
      ctx.before = await snapshot(ctx);
      ctx.response = await api(ctx, 'POST', `/api/address-changes/${ctx.changeId}/approve`, {
        actor: actorOf('Advisor'),
      });
    },
  },
  {
    patterns: ['the approval is refused with a message naming the Tax Operations role'],
    run: async (ctx) => {
      ctx.assert(ctx.response.status >= 400, 'Not refused: ' + ctx.response.status);
      ctx.assert(
        /tax operations/i.test(ctx.response.body?.error?.message || ''),
        'Message: ' + JSON.stringify(ctx.response.body),
      );
    },
  },
  {
    patterns: ['a person acting as Operations opens the change card'],
    run: async (ctx) => openCard(ctx, 'Operations'),
  },
  {
    patterns: ['they see a locked note naming Tax Operations'],
    run: async (ctx) => {
      const locked = card(ctx).locator('.locked');
      ctx.assert((await locked.count()) > 0, 'No locked note');
      ctx.assert(
        /tax operations/i.test(await locked.first().textContent()),
        'Locked note does not name Tax Operations',
      );
    },
  },
  {
    patterns: ['they do not see an approve control for that stage'],
    run: async (ctx) => {
      const n = await card(ctx)
        .getByRole('button', { name: /approve/i })
        .count();
      ctx.assert(n === 0, 'An approve control is shown');
    },
  },
  {
    patterns: ['a person acting as Tax Operations opens the change card'],
    run: async (ctx) => openCard(ctx, 'Tax Operations'),
  },
  {
    patterns: ['they see the approve control for that stage'],
    run: async (ctx) => {
      const b = card(ctx).getByRole('button', { name: /approve/i });
      ctx.assert((await b.count()) > 0 && (await b.first().isVisible()), 'No approve control');
    },
  },
  {
    patterns: [
      'a change waiting for Tax Operations approval was approved at the first stage by the same person who now tries to give the second approval',
    ],
    run: async (ctx) => createChange(ctx, 'tax'),
  },
  {
    patterns: ['that person acting as Tax Operations tries to approve it'],
    run: async (ctx) => {
      ctx.before = await snapshot(ctx);
      const view = (await api(ctx, 'GET', '/api/clients/' + ctx.clientId)).body;
      const first = view.addressChanges[0].history.find((e) => e.action === 'Approved');
      ctx.response = await api(ctx, 'POST', `/api/address-changes/${ctx.changeId}/approve`, {
        actor: { name: first.actor, role: 'TAX_OPERATIONS' },
      });
    },
  },
  {
    patterns: [
      'the approval is refused with a message saying a different person has to approve this stage',
    ],
    run: async (ctx) => {
      ctx.assert(ctx.response.status >= 400, 'Not refused: ' + ctx.response.status);
      ctx.assert(
        /different person/i.test(ctx.response.body?.error?.message || ''),
        'Message: ' + JSON.stringify(ctx.response.body),
      );
    },
  },
  {
    patterns: ['a different person acting as Tax Operations approves it'],
    run: async (ctx) => approveViaUi(ctx, 'Tax Operations'),
  },
  {
    patterns: ["the proposed address becomes the client's mailing address"],
    run: async (ctx) => {
      const shown = (await ctx.page.getByTestId('effective-address').textContent()).trim();
      ctx.assert(shown === fmt(NEW_ADDRESS), `Mailing address shows "${shown}"`);
      const view = (await api(ctx, 'GET', '/api/clients/' + ctx.clientId)).body;
      ctx.assert(
        fmt(view.client.effectiveAddress) === fmt(NEW_ADDRESS),
        'Stored address not updated',
      );
    },
  },
  {
    patterns: ['the change is complete'],
    run: async (ctx) => {
      const view = (await api(ctx, 'GET', '/api/clients/' + ctx.clientId)).body;
      ctx.assert(
        view.addressChanges[0].status === 'EFFECTIVE',
        'Status is ' + view.addressChanges[0].status,
      );
      ctx.assert(
        (await card(ctx).getByText('Effective', { exact: true }).count()) > 0,
        'Card does not show Effective',
      );
    },
  },
  {
    patterns: ['a move to another state is complete', 'a move to another state has taken effect'],
    run: async (ctx) => createChange(ctx, 'complete'),
  },
  {
    patterns: [
      "the history records the Tax Operations approval with that person's name, role and time, followed by the address taking effect",
    ],
    run: async (ctx) => {
      const items = ctx.history.locator('li');
      const texts = await items.allTextContents();
      const t = texts.findIndex(
        (x) => /Approved/.test(x) && /Tara Nguyen/.test(x) && /Tax Operations/.test(x),
      );
      ctx.assert(t >= 0, 'No Tax Operations approval with name and role: ' + texts.join(' | '));
      ctx.assert((await items.nth(t).locator('time').count()) === 1, 'Approval has no time');
      const e = texts.findIndex((x) => /address effective/i.test(x));
      ctx.assert(e > t, 'Address taking effect does not follow the approval');
    },
  },
  {
    patterns: ['the previous address stays in the history'],
    run: async (ctx) => {
      const text = await ctx.history.textContent();
      ctx.assert(text.includes(fmt(ctx.originalAddress)), 'Previous address not in history');
    },
  },
  {
    patterns: ["each approval step shows its approver's name and the time of approval"],
    run: async (ctx) => {
      for (const [label, name] of [
        ['Principal approval', 'Priya Shah'],
        ['Tax Operations approval', 'Tara Nguyen'],
      ]) {
        const step = ctx.steps.locator('.step', { hasText: label });
        const text = (await step.locator('.step-caption').textContent()) || '';
        ctx.assert(text.includes(name), `${label} caption lacks ${name}: ${text}`);
        ctx.assert(/\d{1,2}:\d{2}|\d{4}/.test(text), `${label} caption lacks a time: ${text}`);
      }
    },
  },
  {
    patterns: ['a change is not waiting for approval'],
    run: async (ctx) => {
      ctx.changeId = 'AC-1';
      ctx.clientId = 'C-1002';
    },
  },
  {
    patterns: ['a change does not exist'],
    run: async (ctx) => {
      ctx.changeId = 'AC-9999';
    },
  },
  {
    patterns: ['Tax Operations approval is attempted for that change'],
    run: async (ctx) => {
      ctx.before = await snapshot(ctx);
      ctx.response = await api(ctx, 'POST', `/api/address-changes/${ctx.changeId}/approve`, {
        actor: actorOf('Tax Operations'),
      });
    },
  },
  {
    patterns: ['the approval is refused with a clear message'],
    run: async (ctx) => {
      ctx.assert(
        ctx.response.status >= 400 && ctx.response.status < 500,
        'Not refused: ' + ctx.response.status,
      );
      const m = ctx.response.body?.error?.message;
      ctx.assert(
        typeof m === 'string' && m.length > 5,
        'No clear message: ' + JSON.stringify(ctx.response.body),
      );
    },
  },
  {
    patterns: ['the usual change-of-address notice process runs'],
    run: async (ctx) => {
      await openCard(ctx, 'Advisor');
      ctx.history = card(ctx).getByRole('region', { name: 'History' });
      await ctx.history.waitFor();
    },
  },
  {
    patterns: [
      "the firm's usual change-of-address notice is sent to the client's previous address within 30 days",
    ],
    run: async (ctx) => {
      const text = await ctx.history.textContent();
      ctx.assert(
        /change-of-address notice/i.test(text),
        'History does not mention the change-of-address notice',
      );
      ctx.assert(/previous address/i.test(text), 'Notice is not for the previous address');
      ctx.assert(/30 days/i.test(text), 'No 30 day timing');
    },
  },
];
