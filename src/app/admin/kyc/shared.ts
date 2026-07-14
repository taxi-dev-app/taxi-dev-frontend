export type KycStatus = 'Pending' | 'Review' | 'Approved' | 'Rejected';

export type DocumentStatus = 'verified' | 'pending' | 'missing' | 'rejected' | 'expired';

export interface KycApplication {
  id: string;
  driver: string;
  email: string;
  phone: string;
  nationalId: string;
  vehicleType: string;
  vehiclePlate: string;
  rating: number;
  trips: number;
  city: string;
  status: KycStatus;
  submitted: string;
  livenessScore: number;
  livenessStatus: 'passed' | 'pending' | 'failed';
  documents: {
    driverPhoto: DocumentStatus;
    nationalId: DocumentStatus;
    driverLicense: DocumentStatus;
    vehicleInspection: DocumentStatus;
  };
  expirationDates?: {
    nationalId?: string;
    driverLicense?: string;
    vehicleInspection?: string;
  };
  nationalIdUrl?: string;
  driverLicenseUrl?: string;
  inspectionDocUrl?: string;
}

export const INITIAL_APPLICATIONS: KycApplication[] = [
  { id: 'KYC-109', driver: 'Chhorn Sovann', email: 'chhorn.s@drivermail.com',    phone: '096 123 4567',    nationalId: 'KH-ID-20019872', vehicleType: 'Toyota Camry (Gold)',     vehiclePlate: 'RTN-7798', rating: 0,   trips: 0,   city: 'Phnom Penh',  status: 'Pending',  submitted: '28 May 2024', livenessScore: 94, livenessStatus: 'passed',
    documents: { driverPhoto: 'verified', nationalId: 'verified', driverLicense: 'pending', vehicleInspection: 'verified' },
    expirationDates: { nationalId: '2034-05-12', driverLicense: '2028-05-12', vehicleInspection: '2025-05-12' }
  },
  { id: 'KYC-113', driver: 'Maya Lee',      email: 'maya.lee@drivermail.com',     phone: '+855 12 778 990', nationalId: 'KH-ID-20019873', vehicleType: 'VIP Lexus RX350',        vehiclePlate: 'RTN-0909', rating: 0,   trips: 0,   city: 'Siem Reap',   status: 'Pending',  submitted: '25 May 2024', livenessScore: 88, livenessStatus: 'passed',
    documents: { driverPhoto: 'verified', nationalId: 'verified', driverLicense: 'verified', vehicleInspection: 'missing' },
    expirationDates: { nationalId: '2034-06-10', driverLicense: '2029-01-20' }
  },
  { id: 'KYC-121', driver: 'Sokha Meng',    email: 'sokha.m@example.com',         phone: '+855 77 122 344', nationalId: 'KH-ID-20025590', vehicleType: 'Toyota Fortuner (White)',vehiclePlate: 'RTN-2203', rating: 0,   trips: 0,   city: 'Phnom Penh',  status: 'Review',   submitted: '22 May 2024', livenessScore: 71, livenessStatus: 'pending',
    documents: { driverPhoto: 'pending', nationalId: 'verified', driverLicense: 'expired', vehicleInspection: 'verified' },
    expirationDates: { nationalId: '2033-11-05', driverLicense: '2023-12-01', vehicleInspection: '2025-02-15' }
  },
  { id: 'KYC-118', driver: 'Chantha Ros',   email: 'chantha.r@example.com',       phone: '+855 92 321 765', nationalId: 'KH-ID-20011244', vehicleType: 'Honda CRV (Black)',       vehiclePlate: 'RTN-4412', rating: 4.7, trips: 32,  city: 'Phnom Penh',  status: 'Approved', submitted: '18 May 2024', livenessScore: 98, livenessStatus: 'passed',
    documents: { driverPhoto: 'verified', nationalId: 'verified', driverLicense: 'verified', vehicleInspection: 'verified' },
    expirationDates: { nationalId: '2030-08-22', driverLicense: '2026-08-22', vehicleInspection: '2024-11-10' }
  },
  { id: 'KYC-115', driver: 'Nina Grace',    email: 'nina.grace@drivermail.com',   phone: '+855 12 778 110', nationalId: 'KH-ID-19989901', vehicleType: 'Toyota Camry (Gold)',     vehiclePlate: 'RTN-7798', rating: 4.9, trips: 984, city: 'Phnom Penh',  status: 'Approved', submitted: '10 Mar 2024', livenessScore: 99, livenessStatus: 'passed',
    documents: { driverPhoto: 'verified', nationalId: 'verified', driverLicense: 'verified', vehicleInspection: 'verified' },
    expirationDates: { nationalId: '2035-03-10', driverLicense: '2028-03-10', vehicleInspection: '2025-03-10' }
  },
  { id: 'KYC-102', driver: 'Kosal Vuthy',   email: 'kosal.vuthy@example.com',     phone: '+855 11 889 001', nationalId: 'KH-ID-19977718', vehicleType: 'TukTuk Executive',        vehiclePlate: 'RTN-8812', rating: 0,   trips: 0,   city: 'Battambang',  status: 'Rejected', submitted: '15 May 2024', livenessScore: 48, livenessStatus: 'failed',
    documents: { driverPhoto: 'rejected', nationalId: 'verified', driverLicense: 'missing', vehicleInspection: 'rejected' },
    expirationDates: { nationalId: '2032-09-14' }
  },
];

export const STATUS_META: Record<KycStatus, { cls: string; dot?: string; label: string }> = {
  Pending:  { cls: 'bg-amber-500/10 text-amber-500 border-amber-500/25',      dot: 'bg-amber-500 animate-pulse', label: 'Pending'   },
  Review:   { cls: 'bg-sky-500/10 text-sky-400 border-sky-500/25',            dot: 'bg-sky-400 animate-ping',    label: 'In Review' },
  Approved: { cls: 'bg-emerald-500/10 text-emerald-500 border-emerald-500/25',                                   label: 'Approved'  },
  Rejected: { cls: 'bg-rose-500/10 text-rose-400 border-rose-500/25',                                            label: 'Rejected'  },
};

export const REJECT_PRESET_REASONS = [
  'Invalid or tampered identity documents',
  'Low liveness / biometric score (< 60%)',
  'Driving license does not match ID',
  'Vehicle inspection report missing or expired',
  'Duplicate account detected in the system',
  'Submitted documents are unreadable or blurry',
];
