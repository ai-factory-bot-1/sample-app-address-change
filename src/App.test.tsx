import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createTestApi, fetchFor } from '../server/testing.ts';
import { App } from './App.tsx';
import { DEMO_USERS } from './domain/roles.ts';

type ApiHandle = Parameters<typeof fetchFor>[0];

function openApp(path: string) {
  const { handle } = createTestApi();
  vi.stubGlobal('fetch', fetchFor(handle));
  window.history.pushState(null, '', path);
  return render(<App />);
}

async function openAppAfter(path: string, setup: (handle: ApiHandle) => Promise<void>) {
  const { handle } = createTestApi();
  await setup(handle);
  vi.stubGlobal('fetch', fetchFor(handle));
  window.history.pushState(null, '', path);
  return render(<App />);
}

async function actAs(role: string) {
  await userEvent.selectOptions(screen.getByLabelText('Acting as'), role);
}

beforeEach(() => {
  vi.unstubAllGlobals();
});

describe('client address change', () => {
  it('sends a move to another state for approval, then applies it once approved', async () => {
    openApp('/clients/C-1001');
    const user = userEvent.setup();
    expect(await screen.findByTestId('effective-address')).toHaveTextContent('Princeton, NJ 08542');

    await user.type(screen.getByLabelText('Street address'), '200 Park Avenue');
    await user.type(screen.getByLabelText('City'), 'New York');
    await user.selectOptions(screen.getByLabelText('State'), 'NY');
    await user.type(screen.getByLabelText('ZIP code'), '10166');
    await user.click(screen.getByRole('button', { name: 'Submit address change' }));

    expect(await screen.findByText(/Supervising Principal must approve/)).toBeInTheDocument();
    expect(screen.getByTestId('effective-address')).toHaveTextContent('Princeton, NJ 08542');
    const card = screen.getByRole('article', { name: 'Address change AC-2' });
    expect(within(card).getByText('Awaiting approval')).toBeInTheDocument();
    expect(within(card).getByText('State tax residency certification')).toBeInTheDocument();
    expect(
      within(card).getByText('The current address stays in effect until approval.'),
    ).toBeInTheDocument();

    await actAs('Supervising Principal');
    await user.click(within(card).getByRole('button', { name: 'Approve address change' }));

    expect(
      await screen.findByText(/Tax Operations approval is still required/),
    ).toBeInTheDocument();
    await actAs('Tax Operations');
    await user.click(within(card).getByRole('button', { name: 'Approve address change' }));
    expect(await screen.findByText('Approved. The new address is effective.')).toBeInTheDocument();
    expect(screen.getByTestId('effective-address')).toHaveTextContent(
      '200 Park Avenue, New York, NY 10166',
    );
    const principalStep = within(card).getByText('Principal approval').closest('li') as HTMLElement;
    expect(principalStep).toHaveTextContent('Priya Shah');
    expect(principalStep).toHaveTextContent('Supervising Principal');
    const taxStep = within(card).getByText('Tax Operations approval').closest('li') as HTMLElement;
    expect(taxStep).toHaveTextContent('Taylor Brooks');
    expect(taxStep).toHaveTextContent('Tax Operations');
  });

  it('applies a same-state change immediately with no approval steps', async () => {
    openApp('/clients/C-1001');
    const user = userEvent.setup();
    await screen.findByTestId('effective-address');

    await user.type(screen.getByLabelText('Street address'), '5 Witherspoon Street');
    await user.type(screen.getByLabelText('City'), 'Princeton');
    await user.selectOptions(screen.getByLabelText('State'), 'NJ');
    await user.type(screen.getByLabelText('ZIP code'), '08542');
    expect(screen.getByText(/Stays in NJ.*takes effect as soon as you submit/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Submit address change' }));

    expect(await screen.findByText('The new address is effective.')).toBeInTheDocument();
    expect(screen.getByTestId('effective-address')).toHaveTextContent(
      '5 Witherspoon Street, Princeton, NJ 08542',
    );
    const card = screen.getByRole('article', { name: 'Address change AC-2' });
    const progress = within(card).getByRole('list', { name: 'Progress' });
    expect(within(progress).queryByText('Principal approval')).not.toBeInTheDocument();
    expect(within(progress).queryByText('Tax Operations approval')).not.toBeInTheDocument();
    expect(within(card).getByText('No approval needed')).toBeInTheDocument();
    expect(within(card).queryByText('Tax documents that may be affected')).not.toBeInTheDocument();
  });

  it('shows field errors from the server', async () => {
    openApp('/clients/C-1001');
    const user = userEvent.setup();
    await screen.findByTestId('effective-address');
    await user.click(screen.getByRole('button', { name: 'Submit address change' }));
    expect(await screen.findByText('Enter the street address')).toBeInTheDocument();
    expect(screen.getByText('Enter a 5-digit ZIP code')).toBeInTheDocument();
  });
});

describe('client list', () => {
  it('marks a change awaiting the Supervising Principal and names the waiting role', async () => {
    await openAppAfter('/clients', async (handle) => {
      await handle('POST', '/api/clients/C-1001/address-changes', {
        actor: DEMO_USERS.ADVISOR,
        proposedAddress: {
          line1: '10 Main Street',
          city: 'Austin',
          state: 'TX',
          postalCode: '73301',
        },
      });
    });

    const row = await screen.findByRole('row', { name: /Jordan Lee/ });
    expect(within(row).getByText('Awaiting approval')).toBeInTheDocument();
    expect(row).toHaveTextContent('Supervising Principal');
    expect(row).toHaveClass('needs-person');
    const summary = document.querySelector('.summary');
    expect(summary).not.toBeNull();
    expect(
      within(summary as HTMLElement).getByText('With the Supervising Principal'),
    ).toBeInTheDocument();

    await actAs('Supervising Principal');
    expect(await screen.findByText('Waiting for you · Supervising Principal')).toBeInTheDocument();
  });

  it('marks a change awaiting Tax Operations and names it as the next approver', async () => {
    await openAppAfter('/clients', async (handle) => {
      await handle('POST', '/api/clients/C-1001/address-changes', {
        actor: DEMO_USERS.ADVISOR,
        proposedAddress: {
          line1: '10 Main Street',
          city: 'Austin',
          state: 'TX',
          postalCode: '73301',
        },
      });
      await handle('POST', '/api/address-changes/AC-2/approve', {
        actor: DEMO_USERS.SUPERVISING_PRINCIPAL,
      });
    });

    const row = await screen.findByRole('row', { name: /Jordan Lee/ });
    expect(within(row).getByText('Awaiting Tax Operations')).toBeInTheDocument();
    expect(row).toHaveClass('needs-person');
    const summary = document.querySelector('.summary');
    expect(summary).not.toBeNull();
    expect(within(summary as HTMLElement).getByText('With Tax Operations')).toBeInTheDocument();

    await actAs('Tax Operations');
    expect(await screen.findByText('Waiting for you · Tax Operations')).toBeInTheDocument();
  });
});

describe('account opening', () => {
  it('lets an advisor submit a new application', async () => {
    openApp('/applications/new');
    const user = userEvent.setup();
    await user.type(await screen.findByLabelText('First name'), 'Grace');
    await user.type(screen.getByLabelText('Last name'), 'Hopper');
    await user.type(screen.getByLabelText('Date of birth'), '1990-12-09');
    await user.type(screen.getByLabelText('Email'), 'grace@example.com');
    await user.type(screen.getByLabelText('Phone'), '617-555-0100');
    await user.type(screen.getByLabelText('Street address'), '1 Beacon Street');
    await user.type(screen.getByLabelText('City'), 'Boston');
    await user.selectOptions(screen.getByLabelText('State'), 'MA');
    await user.type(screen.getByLabelText('ZIP code'), '02108');
    await user.selectOptions(screen.getByLabelText('Account type'), 'ROTH_IRA');
    await user.selectOptions(screen.getByLabelText('Investment objective'), 'GROWTH');
    await user.selectOptions(screen.getByLabelText('Risk tolerance'), 'MODERATE');
    await user.click(screen.getByRole('button', { name: 'Submit application' }));

    expect(await screen.findByRole('heading', { name: 'Grace Hopper' })).toBeInTheDocument();
    expect(window.location.pathname).toBe('/applications/APP-2');
    expect(screen.getByText('Awaiting approval')).toBeInTheDocument();
  });

  it('lets Operations approve a submitted application and adds the client', async () => {
    openApp('/applications/APP-1');
    const user = userEvent.setup();
    expect(await screen.findByRole('heading', { name: 'Ethan Brooks' })).toBeInTheDocument();
    expect(screen.getByText(/Waiting for Operations/)).toBeInTheDocument();

    await actAs('Operations');
    await user.click(screen.getByRole('button', { name: 'Approve and open account' }));

    expect(await screen.findByText('Account opened')).toBeInTheDocument();
    await user.click(screen.getByRole('link', { name: 'View client C-1005' }));
    expect(await screen.findByTestId('effective-address')).toHaveTextContent('New York, NY 10036');
  });
});
