/* eslint-disable -- generated code */
const USERS = {
  ADVISOR: { name: 'Alex Morgan', role: 'ADVISOR' },
  SUPERVISING_PRINCIPAL: { name: 'Priya Shah', role: 'SUPERVISING_PRINCIPAL' },
  OPERATIONS: { name: 'Sam Rivera', role: 'OPERATIONS' },
  TAX_OPERATIONS: { name: 'Taylor Brooks', role: 'TAX_OPERATIONS' },
};
const LABELS = {
  ADVISOR: 'Advisor',
  SUPERVISING_PRINCIPAL: 'Supervising Principal',
  OPERATIONS: 'Operations',
  TAX_OPERATIONS: 'Tax Operations',
};
const CLIENT = 'C-1001';
const OTHER = 'C-1002';
const NEW_ADDRESS = { line1: '10 Main Street', city: 'Austin', state: 'TX', postalCode: '73301' };

function st(ctx) {
  ctx.__req24 = ctx.__req24 || {};
  return ctx.__req24;
}
async function api(ctx, method, path, body) {
  const res = await ctx.page.request.fetch(ctx.baseUrl + path, {
    method,
    data: body,
    headers: { 'content-type': 'application/json' },
  });
  let json = null;
  try {
    json = await res.json();
  } catch {}
  return { status: res.status(), body: json };
}
async function view(ctx) {
  const r = await api(ctx, 'GET', `/api/clients/${st(ctx).clientId}`);
  return r.body;
}
async function propose(ctx) {
  const s = st(ctx);
  s.clientId = CLIENT;
  const r = await api(ctx, 'POST', `/api/clients/${CLIENT}/address-changes`, {
    actor: USERS.ADVISOR,
    proposedAddress: NEW_ADDRESS,
  });
  ctx.assert(r.status === 201, `Could not propose change: ${r.status}`);
  s.changeId = r.body.addressChanges[0].id;
  s.original = r.body.client.effectiveAddress;
}
async function approveApi(ctx, role) {
  return api(ctx, 'POST', `/api/address-changes/${st(ctx).changeId}/approve`, {
    actor: USERS[role],
  });
}
async function awaitingPrincipal(ctx) {
  await propose(ctx);
}
async function awaitingTax(ctx) {
  await propose(ctx);
  const r = await approveApi(ctx, 'SUPERVISING_PRINCIPAL');
  ctx.assert(r.status === 200, `Principal approval failed: ${r.status}`);
}
async function setRole(ctx, role) {
  await ctx.page.goto(ctx.baseUrl + '/clients');
  await ctx.page.evaluate((r) => localStorage.setItem('advisor-workstation.role', r), role);
}
async function openClientAs(ctx, role) {
  await setRole(ctx, role);
  await ctx.page.goto(ctx.baseUrl + `/clients/${st(ctx).clientId}`);
  await ctx.page.getByRole('heading', { name: 'Address changes' }).waitFor();
}
const card = (ctx) => ctx.page.getByRole('article').first();
async function approvalText(ctx) {
  return (await ctx.page.getByTestId('approval-status').first().innerText()).replace(/\s+/g, ' ');
}
const approveBtn = (ctx) => ctx.page.getByRole('button', { name: 'Approve address change' });

export default [
  {
    patterns: ['The application is open'],
    run: async (ctx) => {
      await ctx.page.goto(ctx.baseUrl + '/clients');
      await ctx.page.getByLabel('Acting as').waitFor();
    },
  },
  {
    patterns: ['The user selects Tax Operations as the acting role'],
    run: async (ctx) => {
      await ctx.page.getByLabel('Acting as').selectOption({ label: 'Tax Operations' });
    },
  },
  {
    patterns: ['Tax Operations is shown as the acting role'],
    run: async (ctx) => {
      const sel = ctx.page.getByLabel('Acting as');
      const text = await sel.locator('option:checked').innerText();
      ctx.assert(text.trim() === 'Tax Operations', `Acting role is "${text}"`);
    },
  },
  {
    patterns: [
      'A client has an out-of-state address change awaiting Supervising Principal approval',
    ],
    run: async (ctx) => awaitingPrincipal(ctx),
  },
  {
    patterns: ['A client has an out-of-state address change awaiting Tax Operations approval'],
    run: async (ctx) => awaitingTax(ctx),
  },
  {
    patterns: [
      'An out-of-state address change has been approved by the Supervising Principal and Tax Operations',
    ],
    run: async (ctx) => {
      await awaitingTax(ctx);
      const r = await approveApi(ctx, 'TAX_OPERATIONS');
      ctx.assert(r.status === 200, `Tax approval failed: ${r.status}`);
    },
  },
  {
    patterns: ['Another client has no pending address change'],
    run: async (ctx) => {
      st(ctx).otherId = OTHER;
    },
  },
  {
    patterns: ['A Supervising Principal approves the address change'],
    run: async (ctx) => {
      const r = await approveApi(ctx, 'SUPERVISING_PRINCIPAL');
      ctx.assert(r.status === 200, `Approval failed: ${r.status}`);
    },
  },
  {
    patterns: ['The address change remains pending for Tax Operations approval'],
    run: async (ctx) => {
      const v = await view(ctx);
      const c = v.addressChanges[0];
      ctx.assert(c.status !== 'EFFECTIVE' && c.status !== 'REJECTED', `Status is ${c.status}`);
      ctx.assert(/TAX/i.test(c.status), `Not pending Tax Operations: ${c.status}`);
    },
  },
  {
    patterns: ["The client's existing mailing address remains effective"],
    run: async (ctx) => {
      const v = await view(ctx);
      ctx.assert(
        JSON.stringify(v.client.effectiveAddress) === JSON.stringify(st(ctx).original),
        'Effective address changed',
      );
    },
  },
  {
    patterns: ['Tax Operations attempts to approve the address change through the API'],
    run: async (ctx) => {
      st(ctx).results = [await approveApi(ctx, 'TAX_OPERATIONS')];
    },
  },
  {
    patterns: ['The approval is refused'],
    run: async (ctx) => {
      const r = st(ctx).results[0];
      ctx.assert(r.status >= 400 && r.status < 500, `Approval not refused: ${r.status}`);
    },
  },
  {
    patterns: ['The address change remains pending for Supervising Principal approval'],
    run: async (ctx) => {
      const c = (await view(ctx)).addressChanges[0];
      ctx.assert(/PRINCIPAL/i.test(c.status), `Not pending Principal: ${c.status}`);
    },
  },
  {
    patterns: [
      'An Advisor, a Supervising Principal, or an Operations user attempts to approve the address change through the API',
    ],
    run: async (ctx) => {
      st(ctx).results = [];
      for (const role of ['ADVISOR', 'SUPERVISING_PRINCIPAL', 'OPERATIONS']) {
        st(ctx).results.push(await approveApi(ctx, role));
      }
    },
  },
  {
    patterns: ['Each approval attempt is refused'],
    run: async (ctx) => {
      for (const r of st(ctx).results) {
        ctx.assert(r.status >= 400 && r.status < 500, `Attempt not refused: ${r.status}`);
      }
    },
  },
  {
    patterns: ['Tax Operations approves the address change through the API'],
    run: async (ctx) => {
      st(ctx).results = [await approveApi(ctx, 'TAX_OPERATIONS')];
    },
  },
  {
    patterns: ['The approval is accepted'],
    run: async (ctx) => {
      const r = st(ctx).results[0];
      ctx.assert(r.status === 200, `Approval not accepted: ${r.status}`);
    },
  },
  {
    patterns: ['The address change becomes effective'],
    run: async (ctx) => {
      const c = (await view(ctx)).addressChanges[0];
      ctx.assert(c.status === 'EFFECTIVE', `Status is ${c.status}`);
    },
  },
  {
    patterns: ["The client's effective mailing address is the proposed address"],
    run: async (ctx) => {
      const v = await view(ctx);
      ctx.assert(
        JSON.stringify(v.client.effectiveAddress) ===
          JSON.stringify(v.addressChanges[0].proposedAddress),
        'Effective address is not the proposed address',
      );
    },
  },
  {
    patterns: ['Tax Operations approves the address change'],
    run: async (ctx) => {
      await openClientAs(ctx, 'TAX_OPERATIONS');
      await approveBtn(ctx).click();
      await ctx.page.getByText('Approved. The new address is effective.').waitFor();
    },
  },
  {
    patterns: ['The address change history records the Tax Operations approval'],
    run: async (ctx) => {
      const c = (await view(ctx)).addressChanges[0];
      ctx.assert(
        c.history.some((h) => h.role === 'TAX_OPERATIONS' && /approv/i.test(h.action)),
        'No Tax Operations approval in history',
      );
      const hist = (await card(ctx).locator('.history').innerText()).replace(/\s+/g, ' ');
      ctx.assert(
        /Tax Operations/.test(hist) && /approv/i.test(hist),
        'History on page lacks Tax approval',
      );
    },
  },
  {
    patterns: ['An Advisor opens the client page'],
    run: async (ctx) => openClientAs(ctx, 'ADVISOR'),
  },
  {
    patterns: ['The address change shows that neither approver has approved yet'],
    run: async (ctx) => {
      const t = await approvalText(ctx);
      ctx.assert(/no approvals/i.test(t) && !/Approved by/i.test(t), `Got: ${t}`);
    },
  },
  {
    patterns: ['The address change shows that the Supervising Principal must approve next'],
    run: async (ctx) => {
      const t = await approvalText(ctx);
      ctx.assert(/next approver:?\s*Supervising Principal/i.test(t), `Got: ${t}`);
    },
  },
  {
    patterns: ['The address change shows that the Supervising Principal has approved'],
    run: async (ctx) => {
      const t = await approvalText(ctx);
      ctx.assert(/Approved by:?\s*Supervising Principal/i.test(t), `Got: ${t}`);
    },
  },
  {
    patterns: ['The address change shows that Tax Operations must approve next'],
    run: async (ctx) => {
      const t = await approvalText(ctx);
      ctx.assert(/next approver:?\s*Tax Operations/i.test(t), `Got: ${t}`);
    },
  },
  {
    patterns: [
      'The address change shows that both the Supervising Principal and Tax Operations have approved',
    ],
    run: async (ctx) => {
      const t = await approvalText(ctx);
      ctx.assert(
        /Approved by/i.test(t) && /Supervising Principal/.test(t) && /Tax Operations/.test(t),
        `Got: ${t}`,
      );
    },
  },
  {
    patterns: ['The address change does not show an approver still required'],
    run: async (ctx) => {
      const t = await approvalText(ctx);
      ctx.assert(!/next approver/i.test(t) && !/required/i.test(t), `Got: ${t}`);
      const all = await card(ctx).innerText();
      ctx.assert(
        !/approval is required|Waiting for/i.test(all),
        'Card still shows a required approver',
      );
    },
  },
  {
    patterns: ['Tax Operations opens the client page'],
    run: async (ctx) => openClientAs(ctx, 'TAX_OPERATIONS'),
  },
  {
    patterns: ['Tax Operations is presented with the address change approval action'],
    run: async (ctx) => {
      ctx.assert(await approveBtn(ctx).isVisible(), 'Approve button not shown');
    },
  },
  {
    patterns: ['An Advisor, a Supervising Principal, or an Operations user opens the client page'],
    run: async (ctx) => {
      const s = st(ctx);
      s.pages = [];
      for (const role of ['ADVISOR', 'SUPERVISING_PRINCIPAL', 'OPERATIONS']) {
        await openClientAs(ctx, role);
        s.pages.push({
          role,
          text: (await card(ctx).innerText()).replace(/\s+/g, ' '),
          buttons: await approveBtn(ctx).count(),
        });
      }
    },
  },
  {
    patterns: ['Each role is told that Tax Operations approval is required'],
    run: async (ctx) => {
      for (const p of st(ctx).pages) {
        ctx.assert(
          /Tax Operations approval is required/i.test(p.text),
          `${p.role}: not told Tax approval is required`,
        );
      }
    },
  },
  {
    patterns: ['None of those roles is presented with the address change approval action'],
    run: async (ctx) => {
      for (const p of st(ctx).pages) ctx.assert(p.buttons === 0, `${p.role} sees approve action`);
    },
  },
  {
    patterns: ['Tax Operations opens the client list'],
    run: async (ctx) => {
      await setRole(ctx, 'TAX_OPERATIONS');
      await ctx.page.goto(ctx.baseUrl + '/clients');
      await ctx.page.getByRole('table').waitFor();
    },
  },
  {
    patterns: [
      'The client awaiting Tax Operations approval is shown as having a pending address change',
    ],
    run: async (ctx) => {
      const row = ctx.page.getByRole('row').filter({ hasText: CLIENT });
      const t = await row.innerText();
      ctx.assert(!/None open/i.test(t) && /approv|pending|waiting/i.test(t), `Row: ${t}`);
    },
  },
  {
    patterns: ['The approval summary includes that pending change'],
    run: async (ctx) => {
      const item = ctx.page.locator('dt', { hasText: 'Address changes to approve' }).locator('..');
      const t = (await item.innerText()).replace(/\s+/g, ' ');
      ctx.assert(/\b[1-9]\d*\b/.test(t), `Summary: ${t}`);
    },
  },
  {
    patterns: ['Tax Operations filters the list to changes awaiting approval'],
    run: async (ctx) => {
      await ctx.page.getByRole('button', { name: /To approve/ }).click();
    },
  },
  {
    patterns: ['The client awaiting Tax Operations approval remains in the list'],
    run: async (ctx) => {
      ctx.assert(
        (await ctx.page.getByRole('row').filter({ hasText: CLIENT }).count()) > 0,
        'Client missing',
      );
    },
  },
  {
    patterns: ['The client with no pending address change is excluded'],
    run: async (ctx) => {
      ctx.assert(
        (await ctx.page.getByRole('row').filter({ hasText: OTHER }).count()) === 0,
        'Other client still listed',
      );
    },
  },
  {
    patterns: ['A caller requests the client list through the API'],
    run: async (ctx) => {
      st(ctx).list = await api(ctx, 'GET', '/api/clients');
    },
  },
  {
    patterns: ['The client is reported as having a pending address change'],
    run: async (ctx) => {
      const c = st(ctx).list.body.clients.find((x) => x.id === st(ctx).clientId);
      ctx.assert(c && c.pendingChangeStatus, 'Client not reported as pending');
    },
  },
  {
    patterns: ['An Advisor proposes another address change for the client through the API'],
    run: async (ctx) => {
      st(ctx).results = [
        await api(ctx, 'POST', `/api/clients/${st(ctx).clientId}/address-changes`, {
          actor: USERS.ADVISOR,
          proposedAddress: {
            line1: '5 Elm Street',
            city: 'Denver',
            state: 'CO',
            postalCode: '80202',
          },
        }),
      ];
    },
  },
  {
    patterns: ['The proposal is refused'],
    run: async (ctx) => {
      const r = st(ctx).results[0];
      ctx.assert(r.status >= 400 && r.status < 500, `Proposal not refused: ${r.status}`);
    },
  },
  {
    patterns: ['The existing address change remains pending for Tax Operations approval'],
    run: async (ctx) => {
      const v = await view(ctx);
      ctx.assert(
        v.addressChanges.length === 1,
        `Expected 1 change, got ${v.addressChanges.length}`,
      );
      ctx.assert(/TAX/i.test(v.addressChanges[0].status), `Status ${v.addressChanges[0].status}`);
    },
  },
  {
    patterns: ['The Advisor cannot submit another address change'],
    run: async (ctx) => {
      const n = await ctx.page.getByRole('button', { name: 'Submit address change' }).count();
      ctx.assert(n === 0, 'Submit button is available');
    },
  },
  {
    patterns: ['An Advisor is preparing an address change for a client'],
    run: async (ctx) => {
      st(ctx).clientId = CLIENT;
      await openClientAs(ctx, 'ADVISOR');
    },
  },
  {
    patterns: ["The Advisor selects a state different from the client's current state"],
    run: async (ctx) => {
      const f = ctx.page.getByLabel('State');
      if ((await f.evaluate((e) => e.tagName)) === 'SELECT') await f.selectOption('TX');
      else await f.fill('TX');
    },
  },
  {
    patterns: [
      'The Advisor is told before submission that Supervising Principal and Tax Operations approval are both required',
    ],
    run: async (ctx) => {
      const t = (await ctx.page.locator('.route-hint').innerText()).replace(/\s+/g, ' ');
      ctx.assert(
        /Supervising Principal/.test(t) && /Tax Operations/.test(t) && /both/i.test(t),
        `Hint: ${t}`,
      );
    },
  },
  {
    patterns: ['A Supervising Principal approves the address change on the client page'],
    run: async (ctx) => {
      await openClientAs(ctx, 'SUPERVISING_PRINCIPAL');
      await approveBtn(ctx).click();
      await ctx.page
        .getByText(/approval recorded|Approved\./)
        .first()
        .waitFor();
    },
  },
  {
    patterns: ["The page confirms the Supervising Principal's approval"],
    run: async (ctx) => {
      const t = await ctx.page.locator('.notice, [role="status"], [role="alert"]').allInnerTexts();
      ctx.assert(
        t.some((x) => /Supervising Principal/.test(x) && /approv/i.test(x)),
        `Notices: ${t.join(' | ')}`,
      );
    },
  },
  {
    patterns: ['The page indicates that Tax Operations approval is still required'],
    run: async (ctx) => {
      const t = await ctx.page.locator('main').innerText();
      ctx.assert(/Tax Operations approval is still required/i.test(t), 'No still-required message');
    },
  },
  {
    patterns: ['The confirmation does not say that the new address is effective'],
    run: async (ctx) => {
      const t = await ctx.page.locator('.notice, [role="status"], [role="alert"]').allInnerTexts();
      const conf = t.find((x) => /Supervising Principal/.test(x) && /approv/i.test(x)) || '';
      ctx.assert(
        conf && !/address is effective|now effective|takes effect/i.test(conf),
        `Confirmation: ${conf}`,
      );
    },
  },
];
