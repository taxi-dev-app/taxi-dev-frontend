export const adminUser = {
  email: 'admin@example.com',
  password: 'Admin123!',
  name: 'Main Admin',
};

export const superAdminUser = {
  email: 'superadmin@rtn-taxi.com',
  password: 'SuperAdmin123!',
  name: 'Super Admin',
};

export const dashboardStats = {
  revenue: [
    { label: 'Mon', value: 12_400 },
    { label: 'Tue', value: 18_900 },
    { label: 'Wed', value: 21_200 },
    { label: 'Thu', value: 17_800 },
    { label: 'Fri', value: 24_700 },
    { label: 'Sat', value: 28_900 },
    { label: 'Sun', value: 31_500 },
  ],
  activeRides: 84,
  onlineDrivers: 120,
  passengers: 5400,
  pendingKyc: 14,
};

export const driverLocations = [
  { id: 'D001', name: 'Nina Grace', status: 'active', lat: 37.783, lng: -122.408, ride: 'Ride #7421' },
  { id: 'D002', name: 'Elijah Ray', status: 'on_trip', lat: 37.781, lng: -122.412, ride: 'Ride #7423' },
  { id: 'D003', name: 'Maya Lee', status: 'idle', lat: 37.785, lng: -122.405, ride: null },
];

export const drivers = [
  { id: 'driver-001', name: 'Nina Grace', status: 'Active', rating: 4.9, rides: 984, phone: '+1 415 666 1200' },
  { id: 'driver-002', name: 'Elijah Ray', status: 'Suspended', rating: 4.3, rides: 430, phone: '+1 415 666 1285' },
  { id: 'driver-003', name: 'Maya Lee', status: 'Pending', rating: 0, rides: 0, phone: '+1 415 666 1334' },
];

export const kycApplications = [
  { id: 'KYC-109', driver: 'Maya Lee', status: 'Pending', submitted: '2026-05-25' },
  { id: 'KYC-113', driver: 'Aaron J.', status: 'Review', submitted: '2026-05-24' },
];

export const passengers = [
  { id: 'P001', name: 'Selena K.', rides: 18, status: 'Active' },
  { id: 'P002', name: 'Mason R.', rides: 6, status: 'Suspended' },
];

export const rides = [
  { id: 'R-1001', status: 'Active', passenger: 'Selena K.', driver: 'Nina Grace', fare: '$18.60' },
  { id: 'R-1008', status: 'Pending', passenger: 'Mason R.', driver: 'Unassigned', fare: '$0.00' },
];

export const walletTransactions = [
  { id: 'W-100', driver: 'Nina Grace', amount: '$420.00', type: 'Top-up', status: 'Completed' },
  { id: 'W-101', driver: 'Elijah Ray', amount: '$80.00', type: 'Payout', status: 'Pending' },
];

export const payments = [
  { id: 'KHQR-210', amount: '$14.20', status: 'Completed', method: 'KHQR' },
  { id: 'KHQR-215', amount: '$7.95', status: 'Failed', method: 'KHQR' },
];

export const notifications = [
  { id: 'N001', audience: 'Drivers', title: 'Server maintenance', status: 'Sent' },
  { id: 'N002', audience: 'All users', title: 'New promotion live', status: 'Draft' },
];

export const alerts = [
  { id: 'A001', type: 'Fraud', message: 'Multiple failed KYC documents detected' },
  { id: 'A002', type: 'Server', message: 'API latency spike in zone 3' },
];
