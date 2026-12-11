/* eslint-disable -- generated code */
const ROLES = {
  Advisor: { name: 'Alex Morgan', role: 'ADVISOR' },
  'Supervising Principal': { name: 'Priya Shah', role: 'SUPERVISING_PRINCIPAL' },
  Operations: { name: 'Sam Rivera', role: 'OPERATIONS' },
  'Tax Operations': { name: 'Taylor Brooks', role: 'TAX_OPERATIONS' },
};
const CLIENT = 'C-1001';
const NEW_ADDR = { line1: '10 Main Street', city: 'New York', state: 'NY', postalCode: '10001' };
const SAME_STATE = { line1: '99 Other Road', city: 'Trenton', state: 'NJ', postalCode: '08608' };
const STORAGE_KEY = 'advisor-workstation.role';

const post = async (ctx, path, body) => {
  const res = await ctx.page.request.post(ctx.baseUrl + path, { data: body });
  let json = null;
  try {
    json = await res.json();
  } catch {}
  return { status: res.status(), body: json };
};
const getClient = async (ctx, id = CLIENT) => {
  const res = await ctx.page.request.get(ctx.baseUrl + '/api/clients/' + id);
  return await res.json();
};
const getChange = async (ctx) => {
  const view = await getClient(ctx);
  return view.addressChanges.find((c) => c.id === ctx.changeId);
};
const setRole = async (ctx, label) => {
  await ctx.page.goto(ctx.baseUrl + '/clients');
  await ctx.page.getByLabel('Acting as').selectOption({ label });
  ctx.roleLabel = label;
};
const propose = async (ctx, addr = NEW_ADDR, who = 'Advisor') => {
  const res = await post(ctx, `/api/clients/${CLIENT}/address-changes`, {
    actor: ROLES[who],
    proposedAddress: addr,
  });
  ctx.assert(res.status === 201, 'could not propose change: ' + JSON.stringify(res));
  ctx.changeId = res.body.addressChanges[0].id;
  return res;
};
const approve = async (ctx, who) => {
  const res = await post(ctx, `/api/address-changes/${ctx.changeId}/approve`, {
    actor: ROLES[who],
  });
  return res;
};
const toPrincipal = async (ctx) => {
  await propose(ctx);
};
const toTax = async (ctx) => {
  await propose(ctx);
  const r = await approve(ctx, 'Supervising Principal');
  ctx.assert(r.status === 200, 'principal approval failed: ' + JSON.stringify(r));
};
const toEffective = async (ctx) => {
  await toTax(ctx);
  const r = await approve(ctx, 'Tax Operations');
  ctx.assert(r.status === 200, 'tax approval failed: ' + JSON.stringify(r));
};
const reject = (ctx, who, reason) =>
  post(ctx, `/api/address-changes/${ctx.changeId}/reject`, { actor: ROLES[who], reason });
const toRejected = async (ctx) => {
  await toTax(ctx);
  const r = await reject(ctx, 'Tax Operations', 'Documents do not support the move');
  ctx.assert(r.status === 200, 'rejection failed: ' + JSON.stringify(r));
};
const openCard = async (ctx, label) => {
  if (label) await setRole(ctx, label);
  await ctx.page.goto(`${ctx.baseUrl}/clients/${CLIENT}`);
  ctx.card = ctx.page.getByRole('article', { name: `Address change ${ctx.changeId}` });
  await ctx.card.waitFor();
};
const noApproveButNote = async (ctx, roleName) => {
  const n = await ctx.card.getByRole('button', { name: 'Approve address change' }).count();
  ctx.assert(n === 0, 'approve button is shown');
  const locked = ctx.card.locator('.locked');
  ctx.assert((await locked.count()) > 0, 'no locked note shown');
  const text = await locked.first().innerText();
  ctx.assert(text.includes(roleName), `locked note does not name ${roleName}: ${text}`);
};
const expectStatus = (ctx, code, msg) =>
  ctx.assert(
    ctx.res && ctx.res.status === code,
    `${msg}: got ${ctx.res && ctx.res.status} ${JSON.stringify(ctx.res && ctx.res.body)}`,
  );
const expectRefused = (ctx) =>
  ctx.assert(
    ctx.res && ctx.res.status >= 400 && ctx.res.status < 500,
    'expected refusal, got ' + (ctx.res && ctx.res.status),
  );

export default [
  {
    patterns: ['The app is open on any page'],
    run: async (ctx) => {
      await ctx.page.goto(ctx.baseUrl + '/clients');
    },
  },
  {
    patterns: ['a user looks at the Acting as picker in the top bar'],
    run: async (ctx) => {
      await ctx.page.getByLabel('Acting as').waitFor();
    },
  },
  {
    patterns: ['the picker offers Advisor, Supervising Principal, Operations and Tax Operations'],
    run: async (ctx) => {
      const opts = (await ctx.page.getByLabel('Acting as').locator('option').allInnerTexts()).map(
        (s) => s.trim(),
      );
      for (const r of Object.keys(ROLES))
        ctx.assert(opts.includes(r), `picker lacks ${r}: ${opts.join(', ')}`);
    },
  },
  {
    patterns: ['a user is acting as Advisor'],
    run: async (ctx) => {
      await setRole(ctx, 'Advisor');
    },
  },
  {
    patterns: ['the user picks Tax Operations in the Acting as picker'],
    run: async (ctx) => {
      await ctx.page.getByLabel('Acting as').selectOption({ label: 'Tax Operations' });
    },
  },
  {
    patterns: ['Tax Operations is saved as the chosen role in the browser'],
    run: async (ctx) => {
      const v = await ctx.page.evaluate((k) => window.localStorage.getItem(k), STORAGE_KEY);
      ctx.assert(v === 'TAX_OPERATIONS', 'saved role is ' + v);
    },
  },
  {
    patterns: ['the user opens the app again'],
    run: async (ctx) => {
      await ctx.page.goto(ctx.baseUrl + '/clients');
      await ctx.page.reload();
    },
  },
  {
    patterns: ['Tax Operations is the acting role selected'],
    run: async (ctx) => {
      const sel = ctx.page.getByLabel('Acting as');
      await sel.waitFor();
      const label = await sel.evaluate((el) => el.options[el.selectedIndex].text.trim());
      ctx.assert(label === 'Tax Operations', 'selected role is ' + label);
    },
  },
  {
    patterns: ['Tax Operations is the acting role'],
    run: async (ctx) => {
      await setRole(ctx, 'Tax Operations');
    },
  },
  {
    patterns: ['the top bar is shown'],
    run: async (ctx) => {
      await ctx.page.locator('header.topbar').waitFor();
    },
  },
  {
    patterns: ['the name and initials of one fixed demo user for Tax Operations are shown'],
    run: async (ctx) => {
      const text = await ctx.page.locator('header.topbar .user-chip').innerText();
      ctx.assert(text.includes('Taylor Brooks'), 'name not shown: ' + text);
      ctx.assert(/\bTB\b/.test(text), 'initials not shown: ' + text);
    },
  },
  {
    patterns: ['a write request is sent with an actor whose role is Tax Operations'],
    run: async (ctx) => {
      ctx.send = () =>
        post(ctx, `/api/clients/${CLIENT}/address-changes`, {
          actor: ROLES['Tax Operations'],
          proposedAddress: NEW_ADDR,
        });
    },
  },
  {
    patterns: ['the server reads the actor'],
    run: async (ctx) => {
      ctx.res = await ctx.send();
    },
  },
  {
    patterns: ['the actor is accepted as a known role and the action role check runs next'],
    run: async (ctx) => {
      expectStatus(ctx, 403, 'expected the role check to refuse (403), not a validation error');
      ctx.assert(ctx.res.body.error.code === 'FORBIDDEN', 'code ' + ctx.res.body.error.code);
    },
  },
  {
    patterns: ['a write request is sent with an actor whose role is not one of the four roles'],
    run: async (ctx) => {
      ctx.send = () =>
        post(ctx, `/api/clients/${CLIENT}/address-changes`, {
          actor: { name: 'Eve', role: 'JANITOR' },
          proposedAddress: NEW_ADDR,
        });
    },
  },
  {
    patterns: ['the request is rejected and nothing is saved'],
    run: async (ctx) => {
      expectRefused(ctx);
      const view = await getClient(ctx);
      ctx.assert(view.addressChanges.length === 0, 'a change was saved');
    },
  },
  {
    patterns: ['a person acting as Tax Operations tries to propose an address change'],
    run: async (ctx) => {
      ctx.send = () =>
        post(ctx, `/api/clients/${CLIENT}/address-changes`, {
          actor: ROLES['Tax Operations'],
          proposedAddress: NEW_ADDR,
        });
    },
  },
  {
    patterns: ['a person acting as Tax Operations tries to approve a new account application'],
    run: async (ctx) => {
      ctx.send = () =>
        post(ctx, `/api/applications/APP-1/approve`, { actor: ROLES['Tax Operations'] });
    },
  },
  {
    patterns: ['the server handles the request, even though any matching button is not shown'],
    run: async (ctx) => {
      ctx.res = await ctx.send();
    },
  },
  {
    patterns: ['the attempt is refused with a forbidden error and nothing is saved'],
    run: async (ctx) => {
      expectStatus(ctx, 403, 'expected forbidden');
      const view = await getClient(ctx);
      ctx.assert(view.addressChanges.length === 0, 'a change was saved');
    },
  },
  {
    patterns: ['the attempt is refused with a forbidden error'],
    run: async (ctx) => {
      expectStatus(ctx, 403, 'expected forbidden');
      const app = await (
        await ctx.page.request.get(ctx.baseUrl + '/api/applications/APP-1')
      ).json();
      ctx.assert(
        app.application.status === 'SUBMITTED',
        'application status changed to ' + app.application.status,
      );
    },
  },
  {
    patterns: ['an out-of-state address change is waiting for Supervising Principal approval'],
    run: async (ctx) => {
      await toPrincipal(ctx);
    },
  },
  {
    patterns: ['a Supervising Principal approves the change'],
    run: async (ctx) => {
      ctx.res = await approve(ctx, 'Supervising Principal');
      expectStatus(ctx, 200, 'principal approval failed');
    },
  },
  {
    patterns: ['the change is not effective and is waiting for Tax Operations'],
    run: async (ctx) => {
      const c = await getChange(ctx);
      ctx.assert(c.status === 'PENDING_TAX_APPROVAL', 'status is ' + c.status);
    },
  },
  {
    patterns: ["the client's current address stays in effect"],
    run: async (ctx) => {
      const view = await getClient(ctx);
      ctx.assert(
        view.client.effectiveAddress.state === 'NJ' &&
          view.client.effectiveAddress.line1 === '41 Nassau Street',
        'address changed: ' + JSON.stringify(view.client.effectiveAddress),
      );
    },
  },
  {
    patterns: ['the two tax documents stay flagged'],
    run: async (ctx) => {
      const c = await getChange(ctx);
      ctx.assert(
        c.flaggedDocuments.length === 2,
        'flagged documents: ' + c.flaggedDocuments.length,
      );
    },
  },
  {
    patterns: [
      'an out-of-state address change has been approved by a Supervising Principal and then by Tax Operations',
    ],
    run: async (ctx) => {
      await toEffective(ctx);
    },
  },
  {
    patterns: ['the change history is read'],
    run: async (ctx) => {
      ctx.change = await getChange(ctx);
    },
  },
  {
    patterns: [
      "each approval is recorded with the approver's name, role and time of approval, in the order the approvals happened",
    ],
    run: async (ctx) => {
      const ev = ctx.change.history.filter((e) => e.action === 'Approved');
      ctx.assert(ev.length === 2, 'approvals recorded: ' + ev.length);
      ctx.assert(
        ev[0].actor === 'Priya Shah' && ev[0].role === 'SUPERVISING_PRINCIPAL',
        'first approval wrong',
      );
      ctx.assert(
        ev[1].actor === 'Taylor Brooks' && ev[1].role === 'TAX_OPERATIONS',
        'second approval wrong',
      );
      ctx.assert(
        ev.every((e) => !Number.isNaN(Date.parse(e.at))),
        'approval time missing',
      );
      ctx.assert(Date.parse(ev[0].at) <= Date.parse(ev[1].at), 'approvals out of order');
    },
  },
  {
    patterns: ['a Supervising Principal opens the change card'],
    run: async (ctx) => {
      await openCard(ctx, 'Supervising Principal');
    },
  },
  {
    patterns: [
      'the approve button is shown to the Supervising Principal',
      'the approve button is shown to Tax Operations',
    ],
    run: async (ctx) => {
      await ctx.card
        .getByRole('button', { name: 'Approve address change' })
        .waitFor({ timeout: 5000 });
    },
  },
  {
    patterns: ['a user acting as Tax Operations opens the change card'],
    run: async (ctx) => {
      await openCard(ctx, 'Tax Operations');
    },
  },
  {
    patterns: [
      'no approve button is shown and a locked note names the Supervising Principal as the role that must approve',
    ],
    run: async (ctx) => {
      await noApproveButNote(ctx, 'Supervising Principal');
    },
  },
  {
    patterns: ['an out-of-state address change is waiting for Tax Operations approval'],
    run: async (ctx) => {
      await toTax(ctx);
    },
  },
  {
    patterns: [
      'no approve button is shown and a locked note names Tax Operations as the role that must approve',
    ],
    run: async (ctx) => {
      await noApproveButNote(ctx, 'Tax Operations');
    },
  },
  {
    patterns: ['a person requested an out-of-state address change'],
    run: async (ctx) => {
      await propose(ctx);
    },
  },
  {
    patterns: ['that same person tries to approve it at the first stage, whatever their role'],
    run: async (ctx) => {
      ctx.res = await post(ctx, `/api/address-changes/${ctx.changeId}/approve`, {
        actor: { name: 'Alex Morgan', role: 'SUPERVISING_PRINCIPAL' },
      });
    },
  },
  {
    patterns: ['the approval is refused'],
    run: async (ctx) => {
      expectRefused(ctx);
      const c = await getChange(ctx);
      ctx.assert(
        c.status !== 'EFFECTIVE' &&
          !c.history.some((e) => e.action === 'Approved' && e.actor === 'Alex Morgan'),
        'requester approval was recorded',
      );
    },
  },
  {
    patterns: ['a person requested an out-of-state address change that has passed the first stage'],
    run: async (ctx) => {
      await toTax(ctx);
    },
  },
  {
    patterns: ['that same person tries to approve it at the second stage, whatever their role'],
    run: async (ctx) => {
      ctx.res = await post(ctx, `/api/address-changes/${ctx.changeId}/approve`, {
        actor: { name: 'Alex Morgan', role: 'TAX_OPERATIONS' },
      });
    },
  },
  {
    patterns: ['an address change is not waiting for approval'],
    run: async (ctx) => {
      await propose(ctx, SAME_STATE);
    },
  },
  {
    patterns: ['a user tries to approve it'],
    run: async (ctx) => {
      ctx.res = await approve(ctx, 'Supervising Principal');
    },
  },
  {
    patterns: ['the approval is refused with a conflict error'],
    run: async (ctx) => {
      expectStatus(ctx, 409, 'expected conflict');
    },
  },
  {
    patterns: ['an address change is not waiting for Tax Operations approval'],
    run: async (ctx) => {
      await toPrincipal(ctx);
    },
  },
  {
    patterns: ['a user acting as Tax Operations tries to reject it'],
    run: async (ctx) => {
      ctx.res = await reject(ctx, 'Tax Operations', 'Not valid');
    },
  },
  {
    patterns: ['the rejection is refused with a conflict error'],
    run: async (ctx) => {
      expectStatus(ctx, 409, 'expected conflict');
    },
  },
  {
    patterns: ['a user opens the change card'],
    run: async (ctx) => {
      await openCard(ctx, 'Tax Operations');
    },
  },
  {
    patterns: [
      'the steps are shown in order as Requested, Principal approval, Tax Operations approval and In effect',
    ],
    run: async (ctx) => {
      const labels = (await ctx.card.locator('.steps .step-label').allInnerTexts()).map((s) =>
        s.trim(),
      );
      const want = ['Requested', 'Principal approval', 'Tax Operations approval', 'In effect'];
      ctx.assert(JSON.stringify(labels) === JSON.stringify(want), 'steps: ' + labels.join(' | '));
    },
  },
  {
    patterns: ['the Tax Operations approval step is the one waiting for a person'],
    run: async (ctx) => {
      const cur = ctx.card.locator('.steps .step[aria-current="step"]');
      ctx.assert((await cur.count()) === 1, 'expected exactly one current step');
      ctx.assert(
        (await cur.innerText()).includes('Tax Operations approval'),
        'current step is: ' + (await cur.innerText()),
      );
    },
  },
  {
    patterns: ['the status says it is waiting for Tax Operations'],
    run: async (ctx) => {
      const t = await ctx.card.locator('.badge').first().innerText();
      ctx.assert(/Tax Operations/i.test(t), 'status badge: ' + t);
    },
  },
  {
    patterns: ['a user acting as Tax Operations approves the change'],
    run: async (ctx) => {
      await openCard(ctx, 'Tax Operations');
      await ctx.card.getByRole('button', { name: 'Approve address change' }).click();
    },
  },
  {
    patterns: ["the proposed address becomes the client's effective address"],
    run: async (ctx) => {
      const t = ctx.page.getByTestId('effective-address');
      await t.waitFor();
      const deadline = Date.now() + 5000;
      let text = '';
      while (Date.now() < deadline) {
        text = await t.innerText();
        if (text.includes('10 Main Street') && text.includes('NY')) return;
        await ctx.page.waitForTimeout(100);
      }
      ctx.assert(false, 'effective address is: ' + text);
    },
  },
  {
    patterns: [
      'that person is shown a confirmation toast and a page notice that the new address is effective',
    ],
    run: async (ctx) => {
      const toast = ctx.page.locator('.toast');
      await toast.first().waitFor({ timeout: 5000 });
      ctx.assert(
        /approved|effective/i.test(await toast.first().innerText()),
        'toast text: ' + (await toast.first().innerText()),
      );
      const notice = ctx.page.locator('.notice');
      await notice.first().waitFor({ timeout: 5000 });
      ctx.assert(
        /effective/i.test(await notice.first().innerText()),
        'notice text: ' + (await notice.first().innerText()),
      );
    },
  },
  {
    patterns: ['an out-of-state address change becomes effective'],
    run: async (ctx) => {
      await toTax(ctx);
    },
  },
  {
    patterns: ['the change takes effect'],
    run: async (ctx) => {
      ctx.res = await approve(ctx, 'Tax Operations');
      expectStatus(ctx, 200, 'tax approval failed');
    },
  },
  {
    patterns: [
      'the client is sent a notice of the change within 30 days to their previous address, or by another channel the client has agreed to',
    ],
    run: async (ctx) => {
      const c = await getChange(ctx);
      const ev = c.history.find((e) => /notif|notice/i.test(e.action + ' ' + e.detail));
      ctx.assert(ev, 'no client notice recorded in history');
      ctx.assert(/30 days/.test(ev.detail), 'notice does not mention 30 days: ' + ev.detail);
      ctx.assert(
        c.clientNotice && c.clientNotice.sentTo.includes('41 Nassau Street'),
        'notice not sent to previous address',
      );
    },
  },
  {
    patterns: [
      'the change records that the notice was sent, with its date and where it was sent, so anyone opening the change can see the client was told',
    ],
    run: async (ctx) => {
      const c = await getChange(ctx);
      ctx.assert(
        c.clientNotice && !Number.isNaN(Date.parse(c.clientNotice.sentAt)) && c.clientNotice.sentTo,
        'notice record incomplete',
      );
      await openCard(ctx, 'Advisor');
      const t = await ctx.card.innerText();
      ctx.assert(
        /notified/i.test(t) && t.includes('41 Nassau Street'),
        'card does not show the notice',
      );
    },
  },
  {
    patterns: [
      'a user acting as a role other than Tax Operations tries to reject it, even though any reject button is not shown',
    ],
    run: async (ctx) => {
      ctx.res = await reject(ctx, 'Supervising Principal', 'Not valid');
    },
  },
  {
    patterns: ['the rejection is refused with a forbidden error'],
    run: async (ctx) => {
      expectStatus(ctx, 403, 'expected forbidden');
      const c = await getChange(ctx);
      ctx.assert(c.status === 'PENDING_TAX_APPROVAL', 'status changed to ' + c.status);
    },
  },
  {
    patterns: [
      'a user acting as Tax Operations tries to reject a change waiting for Tax Operations without giving a reason',
    ],
    run: async (ctx) => {
      await toTax(ctx);
      await openCard(ctx, 'Tax Operations');
    },
  },
  {
    patterns: ['the rejection is submitted'],
    run: async (ctx) => {
      await ctx.card.getByRole('button', { name: 'Reject address change' }).click();
    },
  },
  {
    patterns: ['the rejection is refused'],
    run: async (ctx) => {
      await ctx.card.locator('.field-error').waitFor({ timeout: 5000 });
      const c = await getChange(ctx);
      ctx.assert(c.status === 'PENDING_TAX_APPROVAL', 'status changed to ' + c.status);
    },
  },
  {
    patterns: ['a message is shown next to the reason field'],
    run: async (ctx) => {
      const f = ctx.card.locator('.field', { has: ctx.page.getByLabel('Reason for rejection') });
      const t = (await f.locator('.field-error').innerText()).trim();
      ctx.assert(t.length > 0, 'no message next to the reason field');
    },
  },
  {
    patterns: [
      'a user acting as Tax Operations rejects a change waiting for Tax Operations with a reason',
    ],
    run: async (ctx) => {
      await toRejected(ctx);
      ctx.reason = 'Documents do not support the move';
    },
  },
  {
    patterns: ['the rejection is recorded'],
    run: async (ctx) => {
      const c = await getChange(ctx);
      ctx.assert(c.status === 'REJECTED', 'status is ' + c.status);
    },
  },
  {
    patterns: ["the client's current address stays as it was"],
    run: async (ctx) => {
      const view = await getClient(ctx);
      ctx.assert(view.client.effectiveAddress.line1 === '41 Nassau Street', 'address changed');
      await openCard(ctx, 'Tax Operations');
      ctx.assert(
        (await ctx.page.getByTestId('effective-address').innerText()).includes('41 Nassau Street'),
        'address on page changed',
      );
    },
  },
  {
    patterns: ['the two tax documents are no longer flagged'],
    run: async (ctx) => {
      const c = await getChange(ctx);
      ctx.assert(c.flaggedDocuments.length === 0, 'documents still flagged');
    },
  },
  {
    patterns: ['the change shows as denied with the reason given'],
    run: async (ctx) => {
      await openCard(ctx, 'Tax Operations');
      const t = await ctx.card.innerText();
      ctx.assert(/denied/i.test(t), 'card does not show denied');
      ctx.assert(t.includes(ctx.reason), 'card does not show the reason');
    },
  },
  {
    patterns: [
      'the rejection is recorded with the name of the person who rejected it, their role, the time, the change and the reason',
    ],
    run: async (ctx) => {
      const ev = ctx.change.history.find((e) => e.action === 'Rejected');
      ctx.assert(ev, 'no rejection event');
      ctx.assert(ev.actor === 'Taylor Brooks' && ev.role === 'TAX_OPERATIONS', 'wrong rejecter');
      ctx.assert(!Number.isNaN(Date.parse(ev.at)), 'no time');
      ctx.assert(
        ev.detail.includes(ctx.changeId) && ev.detail.includes(ctx.reason),
        'detail lacks change or reason: ' + ev.detail,
      );
    },
  },
  {
    patterns: [
      'an out-of-state address change for a client has been rejected',
      'an out-of-state address change has been rejected',
    ],
    run: async (ctx) => {
      await toRejected(ctx);
    },
  },
  {
    patterns: ['an Advisor requests another address change for that client'],
    run: async (ctx) => {
      ctx.res = await post(ctx, `/api/clients/${CLIENT}/address-changes`, {
        actor: ROLES.Advisor,
        proposedAddress: {
          line1: '5 Elm Street',
          city: 'Austin',
          state: 'TX',
          postalCode: '73301',
        },
      });
    },
  },
  {
    patterns: ['the new request is accepted because no change is waiting for that client'],
    run: async (ctx) => {
      expectStatus(ctx, 201, 'expected request to be accepted');
    },
  },
  {
    patterns: ['a user views the client list, the client page, the approval counts and search'],
    run: async (ctx) => {
      await setRole(ctx, 'Advisor');
    },
  },
  {
    patterns: ['the change still counts as waiting in each of those places'],
    run: async (ctx) => {
      const p = ctx.page;
      await p.goto(ctx.baseUrl + '/clients');
      const row = p.locator('tr', { hasText: 'Jordan Lee' });
      await row.waitFor();
      ctx.assert(/Awaiting/.test(await row.innerText()), 'client list row not waiting');
      ctx.assert(
        await row.evaluate((r) => r.classList.contains('needs-person')),
        'row not flagged',
      );
      const summary = await p.locator('main').innerText();
      ctx.assert(/1 address change needs approval/.test(summary), 'page count missing');
      ctx.assert(
        (await p.getByText('Waiting for you').or(p.getByText('With the approver')).count()) > 0,
        'approval count note missing',
      );
      await p.keyboard.press('Control+k');
      await p.locator('[role=dialog] input').fill('Jordan');
      const item = p.locator('.palette-item', { hasText: 'Jordan Lee' });
      await item.waitFor();
      ctx.assert((await item.locator('i.dot').count()) > 0, 'search does not show waiting dot');
      await p.keyboard.press('Escape');
      await p.goto(`${ctx.baseUrl}/clients/${CLIENT}`);
      await p.locator('.pending-note').waitFor({ timeout: 5000 });
      ctx.waitingNote = await p.locator('.pending-note').innerText();
    },
  },
  {
    patterns: ['the client page shows a note that the current address stays in effect'],
    run: async (ctx) => {
      const t = ctx.waitingNote || (await ctx.page.locator('.pending-note').innerText());
      ctx.assert(/stays in effect/i.test(t), 'note: ' + t);
    },
  },
  {
    patterns: ['the change no longer counts as waiting in any of those places'],
    run: async (ctx) => {
      const p = ctx.page;
      await p.goto(ctx.baseUrl + '/clients');
      const row = p.locator('tr', { hasText: 'Jordan Lee' });
      await row.waitFor();
      ctx.assert(!/Awaiting/.test(await row.innerText()), 'client list row still waiting');
      ctx.assert(
        !(await row.evaluate((r) => r.classList.contains('needs-person'))),
        'row still flagged',
      );
      const main = await p.locator('main').innerText();
      ctx.assert(!/needs? approval/.test(main), 'page still counts a change to approve');
      ctx.assert(/Nothing is waiting/.test(main), 'approval count note not "Nothing is waiting"');
      await p.keyboard.press('Control+k');
      await p.locator('[role=dialog] input').fill('Jordan');
      const item = p.locator('.palette-item', { hasText: 'Jordan Lee' });
      await item.waitFor();
      ctx.assert((await item.locator('i.dot').count()) === 0, 'search still shows waiting dot');
      await p.keyboard.press('Escape');
      await p.goto(`${ctx.baseUrl}/clients/${CLIENT}`);
      await p.getByTestId('effective-address').waitFor();
      ctx.assert(
        (await p.locator('.pending-note').count()) === 0,
        'client page still shows waiting note',
      );
    },
  },
  {
    patterns: [
      'an out-of-state address change is waiting for Tax Operations approval and a user is acting as Tax Operations',
    ],
    run: async (ctx) => {
      await toTax(ctx);
      await setRole(ctx, 'Tax Operations');
    },
  },
  {
    patterns: [
      'an out-of-state address change is waiting for Supervising Principal approval and a user is acting as Supervising Principal',
    ],
    run: async (ctx) => {
      await toPrincipal(ctx);
      await setRole(ctx, 'Supervising Principal');
    },
  },
  {
    patterns: ['the user views the client list approval note'],
    run: async (ctx) => {
      await ctx.page.goto(ctx.baseUrl + '/clients');
      await ctx.page.locator('table').waitFor();
    },
  },
  {
    patterns: ["the note reads 'Waiting for you'"],
    run: async (ctx) => {
      const s = ctx.page.locator('main').getByText('Waiting for you', { exact: true });
      await s.first().waitFor({ timeout: 5000 });
    },
  },
  {
    patterns: ['a user acting as Advisor views the client list approval note'],
    run: async (ctx) => {
      await setRole(ctx, 'Advisor');
      await ctx.page.locator('table').waitFor();
    },
  },
  {
    patterns: ['the note reads that it is with the approver'],
    run: async (ctx) => {
      await ctx.page
        .locator('main')
        .getByText(/with the approver/i)
        .first()
        .waitFor({ timeout: 5000 });
    },
  },
];
