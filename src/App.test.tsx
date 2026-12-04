import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createTestApi, fetchFor } from '../server/testing.ts';
import { App } from './App.tsx';

function openApp(path: string) {
  const { handle } = createTestApi();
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
  it('sends a move to another state for approval, then applies it once both roles approve', async () => {
    openApp('/clients/C-1001');
    const user = userEvent.setup();
    expect(await screen.findByTestId('effective-address')).toHaveTextContent('Princeton, NJ 08542');

    await user.type(screen.getByLabelText('Street address'), '200 Park Avenue');
    await user.type(screen.getByLabelText('City'), 'New York');
    await user.selectOptions(screen.getByLabelText('State'), 'NY');
    await user.type(screen.getByLabelText('ZIP code'), '10166');
    await user.click(screen.getByRole('button', { name: 'Submit address change' }));

    expect(
      await screen.findByText(/Supervising Principal and Tax Operations must approve/),
    ).toBeInTheDocument();
    expect(screen.getByTestId('effective-address')).toHaveTextContent('Princeton, NJ 08542');
    const card = screen.getByRole('article', { name: 'Address change AC-2' });
    expect(within(card).getByText('Awaiting approval')).toBeInTheDocument();
    expect(within(card).getByText('State tax residency certification')).toBeInTheDocument();
    expect(within(card).getByText('Supervising Principal approval')).toBeInTheDocument();
    expect(within(card).getByText('Tax Operations approval')).toBeInTheDocument();

    await actAs('Supervising Principal');
    await user.click(within(card).getByRole('button', { name: 'Approve address change' }));

    expect(await screen.findByText(/still needs Tax Operations approval/)).toBeInTheDocument();
    expect(screen.getByTestId('effective-address')).toHaveTextContent('Princeton, NJ 08542');
    expect(
      within(card).queryByRole('button', { name: 'Approve address change' }),
    ).not.toBeInTheDocument();
    expect(within(card).getByText('Tax Operations approval')).toBeInTheDocument();

    await actAs('Tax Operations');
    await user.click(
      within(screen.getByRole('article', { name: 'Address change AC-2' })).getByRole('button', {
        name: 'Approve address change',
      }),
    );

    expect(await screen.findByText('Approved. The new address is effective.')).toBeInTheDocument();
    expect(screen.getByTestId('effective-address')).toHaveTextContent(
      '200 Park Avenue, New York, NY 10166',
    );
  });

  it('shows both approvers on the card and clears the waiting status in the client list', async () => {
    openApp('/clients/C-1001');
    const user = userEvent.setup();
    await screen.findByTestId('effective-address');
    await user.type(screen.getByLabelText('Street address'), '200 Park Avenue');
    await user.type(screen.getByLabelText('City'), 'New York');
    await user.selectOptions(screen.getByLabelText('State'), 'NY');
    await user.type(screen.getByLabelText('ZIP code'), '10166');
    await user.click(screen.getByRole('button', { name: 'Submit address change' }));
    await screen.findByRole('article', { name: 'Address change AC-2' });

    await actAs('Supervising Principal');
    await user.click(screen.getByRole('button', { name: 'Approve address change' }));
    await screen.findByText(/still needs Tax Operations approval/);

    await actAs('Tax Operations');
    await user.click(screen.getByRole('button', { name: 'Approve address change' }));
    await screen.findByText('Approved. The new address is effective.');
    const card = screen.getByRole('article', { name: 'Address change AC-2' });
    expect(within(card).getByText('Priya Shah')).toBeInTheDocument();
    expect(within(card).getByText('Taylor Brooks')).toBeInTheDocument();
    expect(within(card).getByText('Effective')).toBeInTheDocument();

    const mainNav = screen.getByRole('navigation', { name: 'Main' });
    await user.click(within(mainNav).getByRole('link', { name: 'Clients' }));
    expect(await screen.findByRole('heading', { name: 'Clients' })).toBeInTheDocument();
    const row = (await screen.findByText('jordan.lee@example.com')).closest('tr');
    expect(row).not.toBeNull();
    expect(within(row!).getByText('None open')).toBeInTheDocument();
    expect(within(row!).queryByText('Awaiting approval')).not.toBeInTheDocument();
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

describe('acting role', () => {
  it('offers Tax Operations in the Acting as picker and switches the acting user', async () => {
    openApp('/clients');
    const picker = await screen.findByLabelText('Acting as');
    expect(within(picker).getByRole('option', { name: 'Tax Operations' })).toBeInTheDocument();
    expect(within(picker).getByRole('option', { name: 'Advisor' })).toBeInTheDocument();
    expect(
      within(picker).getByRole('option', { name: 'Supervising Principal' }),
    ).toBeInTheDocument();
    expect(within(picker).getByRole('option', { name: 'Operations' })).toBeInTheDocument();

    await actAs('Tax Operations');
    expect(screen.getByText('Taylor Brooks')).toBeInTheDocument();
    expect(picker).toHaveValue('TAX_OPERATIONS');
  });
});
