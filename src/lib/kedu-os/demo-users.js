export const DEMO_ACCOUNTS = [
  { id: 'owner', name: 'Kedu Demo Owner', email: 'owner@kedu.demo', passcode: 'Kedu-Owner-Demo-2026', role: 'owner', portal: 'command', title: 'Group owner', description: 'Group-wide overview, approvals and portfolio signals.' },
  { id: 'admin', name: 'Kedu Demo Administrator', email: 'admin@kedu.demo', passcode: 'Kedu-Admin-Demo-2026', role: 'admin', portal: 'admin', title: 'Platform administrator', description: 'Demo users, access controls and system activity.' },
  { id: 'staff', name: 'Kedu Demo Staff Member', email: 'staff@kedu.demo', passcode: 'Kedu-Staff-Demo-2026', role: 'staff', portal: 'workforce', title: 'Business staff', description: 'Daily tasks, a till shift and stock operations.' },
  { id: 'supplier', name: 'Kedu Demo Supplier', email: 'supplier@kedu.demo', passcode: 'Kedu-Supplier-Demo-2026', role: 'supplier', portal: 'supplier', title: 'Supplier', description: 'Assigned purchase orders and delivery updates.' },
  { id: 'customer', name: 'Kedu Demo Customer', email: 'customer@kedu.demo', passcode: 'Kedu-Customer-Demo-2026', role: 'customer', portal: 'customer', title: 'Customer', description: 'Demo orders, receipts and support requests.' },
  { id: 'partner', name: 'Kedu Demo Partner', email: 'partner@kedu.demo', passcode: 'Kedu-Partner-Demo-2026', role: 'partner', portal: 'partner', title: 'Business partner', description: 'Assigned collaboration items and milestones.' },
];

export const PORTAL_LABELS = {
  command: 'Command Centre',
  admin: 'Administration',
  workforce: 'Workforce',
  supplier: 'Supplier portal',
  customer: 'Customer portal',
  partner: 'Partner portal',
};

export function getPublicDemoAccounts() {
  return DEMO_ACCOUNTS.map(({ passcode, ...account }) => account);
}
