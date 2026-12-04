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
  it('waits for Tax Operations after the Principal approves, then applies the change', async () => {
    openApp('/clients/C-1001');
    const user = userEvent.setup();
    expect(await screen.findByTestId('effective-address')).toHaveTextContent('Princeton, NJ 08542');

    await user.type(screen.getByLabelText('Street address'), '200 Park Avenue');
    await user.type(screen.getByLabelText('City'), 'New York');
    await user.selectOptions(screen.getByLabelText('State'), 'NY');
    await user.type(screen.getByLabelText('ZIP code'), '10166');
    await user.click(screen.getByRole('button', { name: 'Submit address change' }));

    expect(
      await screen.findByText(/Supervising Principal then Tax Operations must approve/),
    ).toBeInTheDocument();
    expect(screen.getByTestId('effective-address')).toHaveTextContent('Princeton, NJ 08542');
    const card = screen.getByRole('article', { name: 'Address change AC-2' });
    expect(within(card).getByText('Awaiting approval')).toBeInTheDocument();
    expect(within(card).getByText('State tax residency certification')).toBeInTheDocument();

    await actAs('Supervising Principal');
    await user.click(within(card).getByRole('button', { name: 'Approve address change' }));

    const firstResult = await screen.findByText(/now waits for Tax Operations approval/);
    expect(firstResult).toHaveTextContent('The new address is not yet effective.');
    expect(screen.getByTestId('effective-address')).toHaveTextContent('Princeton, NJ 08542');
    const taxStep = within(card).getByText('Tax Operations approval').closest('li');
    expect(taxStep).toHaveAttribute('aria-current', 'step');
    expect(within(card).getByText('In effect').closest('li')).not.toHaveAttribute('aria-current');

    await actAs('Tax Operations');
    await user.click(within(card).getByRole('button', { name: 'Approve address change' }));

    expect(await screen.findByText('Approved. The new address is effective.')).toBeInTheDocument();
    expect(screen.getByTestId('effective-address')).toHaveTextContent(
      '200 Park Avenue, New York, NY 10166',
    );
    expect(within(card).getByText('In effect').closest('li')).toHaveClass('is-done');
  });

  it('shows only a note when the current role cannot approve at this stage', async () => {
    openApp('/clients/C-1001');
    const user = userEvent.setup();
    await screen.findByTestId('effective-address');
    await user.type(screen.getByLabelText('Street address'), '200 Park Avenue');
    await user.type(screen.getByLabelText('City'), 'New York');
    await user.selectOptions(screen.getByLabelText('State'), 'NY');
    await user.type(screen.getByLabelText('ZIP code'), '10166');
    await user.click(screen.getByRole('button', { name: 'Submit address change' }));
    const card = await screen.findByRole('article', { name: 'Address change AC-2' });

    await actAs('Tax Operations');
    expect(within(card).queryByRole('button', { name: 'Approve address change' })).toBeNull();
    expect(
      within(card).getByText(/Waiting for Supervising Principal approval/),
    ).toBeInTheDocument();

    await actAs('Supervising Principal');
    await user.click(within(card).getByRole('button', { name: 'Approve address change' }));
    await screen.findByText(/now waits for Tax Operations approval/);

    expect(within(card).queryByRole('button', { name: 'Approve address change' })).toBeNull();
    expect(within(card).getByText(/Waiting for Tax Operations approval/)).toBeInTheDocument();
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

describe('acting-as roles', () => {
  it('offers Tax Operations and shows its own demo user', async () => {
    openApp('/clients');
    await actAs('Tax Operations');
    expect(screen.getByLabelText('Acting as')).toHaveValue('TAX_OPERATIONS');
    expect(screen.getByText('Taylor Brooks')).toBeInTheDocument();
    expect(screen.getByText('TB')).toBeInTheDocument();
  });
});
