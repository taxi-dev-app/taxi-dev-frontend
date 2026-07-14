export type DisputeStatus = 'Open' | 'In Progress' | 'Resolved' | 'Closed';
export type DisputeType = 'Passenger → Driver' | 'Driver → Passenger' | 'Driver → Company' | 'Passenger → Company' | 'Passenger → Passenger';

export interface AdminNote {
  text: string;
  time: string;
}

export interface TimelineEvent {
  time: string;
  event: string;
  type: 'info' | 'alert' | 'success';
}

export interface EvidenceFile {
  name: string;
  type: 'image' | 'pdf' | 'video';
  size: string;
  url: string;
  previewContent?: string;
}

export interface Dispute {
  id: string;
  type: DisputeType;
  complainant: string;
  respondent: string;
  complainantPhone: string;
  respondentPhone: string;
  rideId: string;
  reason: string;
  detail: string;
  status: DisputeStatus;
  priority: 'High' | 'Medium' | 'Low';
  date: string;
  resolvedDate?: string;
  adminNotes: AdminNote[];
  warned: boolean;
  suspendedParty?: 'Complainant' | 'Respondent' | 'Both' | 'None';
  rideTimeline: TimelineEvent[];
  evidenceLocker: EvidenceFile[];
}

export const DISPUTES: Dispute[] = [
  {
    id: 'DISP-202505-001', type: 'Passenger → Driver',
    complainant: 'Heng Chanthy', respondent: 'Chantha Ros',
    complainantPhone: '+855 12 345 678', respondentPhone: '+855 16 998 001',
    rideId: 'R-1023', reason: 'Driver was rude and took wrong route',
    detail: 'Passenger reports that the driver ignored navigation and took a longer route intentionally, then became verbally aggressive when questioned.',
    status: 'Open', priority: 'High', date: '2026-05-29', adminNotes: [], warned: false, suspendedParty: 'None',
    rideTimeline: [
      { time: '08:00 AM', event: 'Ride requested by Heng Chanthy (BKK1)', type: 'info' },
      { time: '08:04 AM', event: 'Driver Chantha Ros accepted request', type: 'info' },
      { time: '08:12 AM', event: 'Driver arrived at pickup point', type: 'success' },
      { time: '08:15 AM', event: 'Trip started', type: 'info' },
      { time: '08:24 AM', event: 'Route detour detected by GPS telemetry (+2.4km deviation)', type: 'alert' },
      { time: '08:27 AM', event: 'Passenger clicked in-app Safety Assistance (Panic Trigger)', type: 'alert' },
      { time: '08:42 AM', event: 'Trip completed manually by driver near Toul Kork', type: 'success' }
    ],
    evidenceLocker: [
      { name: 'gps_deviation_log.pdf', type: 'pdf', size: '1.2 MB', url: '#', previewContent: 'Telemetry Log: Route deviation exceeding 2km detected. Driver trajectory bypassed route 371 in Phnom Penh, choosing unpaved detour blocks. Speed telemetry peaked at 74km/h in congested zones.' },
      { name: 'passenger_chat_export.pdf', type: 'pdf', size: '340 KB', url: '#', previewContent: 'Chat Log:\nPassenger: "Why are we going here? This is not the highway."\nDriver: "I know a shortcut. Do not tell me how to drive."\nPassenger: "Please stick to the map. I am in a rush."\nDriver: "Quiet. I am driving. If you do not like it, get out."' }
    ]
  },
  {
    id: 'DISP-202505-002', type: 'Passenger → Driver',
    complainant: 'Ly Sovann', respondent: 'Nina Grace',
    complainantPhone: '+855 97 654 321', respondentPhone: '+855 77 891 234',
    rideId: 'R-1031', reason: 'Overcharged for the trip',
    detail: 'Passenger was charged $18.50 but meter showed $12.00. Driver claims surge pricing applied, passenger was not notified.',
    status: 'In Progress', priority: 'Medium', date: '2026-05-28', adminNotes: [
      { text: 'Reviewed trip logs. Surge pricing was active but notification was suppressed by a bug.', time: '2026-05-28 14:30' },
    ], warned: false, suspendedParty: 'None',
    rideTimeline: [
      { time: '11:15 AM', event: 'Booking created with standard pricing tier', type: 'info' },
      { time: '11:25 AM', event: 'Passenger boarded', type: 'success' },
      { time: '11:55 AM', event: 'System surge multiplier updated mid-run to 1.5x', type: 'alert' },
      { time: '12:10 PM', event: 'Trip ended, system applied surge tariff automatically', type: 'info' }
    ],
    evidenceLocker: [
      { name: 'receipt_invoice.pdf', type: 'pdf', size: '420 KB', url: '#', previewContent: 'Billing Breakdown:\nBase Fare: $1.50\nDistance (14.2 km): $8.52\nTime (23 mins): $1.98\nSurge Multiplier (1.5x): $6.50\nTotal Charge: $18.50' }
    ]
  },
  {
    id: 'DISP-202505-006', type: 'Passenger → Passenger',
    complainant: 'Chan Dara', respondent: 'Vanna Sopheap',
    complainantPhone: '+855 88 111 222', respondentPhone: '+855 99 222 333',
    rideId: 'S-901 (Seat 2 vs 3)', reason: 'Passenger spilled coffee on my luggage',
    detail: 'Complainant reports that the other passenger in Seat 3 spilled coffee on their designer backpack and refused to apologize or offer compensation during the transit from Phnom Penh to Siem Reap.',
    status: 'Open', priority: 'Medium', date: '2026-05-25', adminNotes: [], warned: false, suspendedParty: 'None',
    rideTimeline: [
      { time: '08:00 AM', event: 'Boarded Phnom Penh Terminal VIP Van S-901', type: 'info' },
      { time: '09:30 AM', event: 'Pitstop near Kampong Thom Terminal', type: 'info' },
      { time: '09:45 AM', event: 'Passenger in Seat 3 boarded back holding hot coffee container', type: 'alert' },
      { time: '10:15 AM', event: 'Slight highway bump, coffee spilled onto luggage compartment', type: 'alert' },
      { time: '12:30 PM', event: 'Arrived at Siem Reap Terminal, verbal argument logged at terminal desk', type: 'alert' }
    ],
    evidenceLocker: [
      { name: 'luggage_damage.jpg', type: 'image', size: '1.8 MB', url: '#', previewContent: 'Luggage Damage: Photograph showing large brown liquid stains covering the upper leather handles of complainant\'s brown canvas traveling bag.' },
      { name: 'dashcam_compartment.mp4', type: 'video', size: '8.4 MB', url: '#', previewContent: 'Internal Cabin Cam clip: Shows passenger in Row 2 holding open lid coffee cup. Vehicle hits highway standard divider. Coffee spills backward onto the luggage compartment rack.' }
    ]
  },
  {
    id: 'DISP-202505-003', type: 'Driver → Company',
    complainant: 'Somnang Kor', respondent: 'RTN Platform',
    complainantPhone: '+855 89 112 233', respondentPhone: 'support@rtn.com',
    rideId: 'R-1038', reason: 'Commission rate dispute',
    detail: 'Driver disputes 25% commission deduction claiming they were onboarded under an 18% agreement. No signed contract on file.',
    status: 'Open', priority: 'Medium', date: '2026-05-28', adminNotes: [], warned: false, suspendedParty: 'None',
    rideTimeline: [
      { time: '09:00 AM', event: 'Driver Somnang Kor signed up on platform', type: 'info' },
      { time: '02:00 PM', event: 'Commission deduction rate set to standard 25%', type: 'info' }
    ],
    evidenceLocker: []
  },
  {
    id: 'DISP-202505-004', type: 'Passenger → Driver',
    complainant: 'Kim Chenda', respondent: 'Vireak Chea',
    complainantPhone: '+855 11 987 654', respondentPhone: '+855 69 443 221',
    rideId: 'R-1042', reason: 'Driver no-show, fare charged',
    detail: 'Driver marked ride as completed without picking up passenger. Full fare was deducted from passenger wallet.',
    status: 'Resolved', priority: 'High', date: '2026-05-27', resolvedDate: '2026-05-28',
    adminNotes: [{ text: 'Refund issued. Driver received a formal warning.', time: '2026-05-28 09:15' }], warned: true, suspendedParty: 'None',
    rideTimeline: [
      { time: '03:00 PM', event: 'Ride requested', type: 'info' },
      { time: '03:15 PM', event: 'Driver marked "Arrived" but GPS telemetry shows driver was 800m away', type: 'alert' },
      { time: '03:20 PM', event: 'Driver marked "Trip Completed" without passenger pickup', type: 'alert' }
    ],
    evidenceLocker: [
      { name: 'gps_discrepancy_report.pdf', type: 'pdf', size: '850 KB', url: '#', previewContent: 'Discrepancy: Passenger was located at Rose Condominium BKK. Driver telemetry placed driver near Olympic Stadium when marking pickup and trip start. Distance gap: 1.4km.' }
    ]
  },
  {
    id: 'DISP-202505-005', type: 'Driver → Passenger',
    complainant: 'John Doe', respondent: 'Bou Reaksa',
    complainantPhone: '+855 77 111 222', respondentPhone: '+855 92 333 444',
    rideId: 'R-1055', reason: 'Passenger left trash in vehicle',
    detail: 'Driver reported passenger left food waste and spilled a drink. Cleaning fee not applied automatically.',
    status: 'Closed', priority: 'Low', date: '2026-05-26', resolvedDate: '2026-05-27',
    adminNotes: [{ text: '$5 cleaning fee manually charged to passenger wallet.', time: '2026-05-27 11:00' }], warned: false, suspendedParty: 'None',
    rideTimeline: [
      { time: '04:10 PM', event: 'Passenger boarded', type: 'info' },
      { time: '04:45 PM', event: 'Passenger got out', type: 'info' },
      { time: '04:50 PM', event: 'Driver submitted cleaning fee request with photo evidence', type: 'alert' }
    ],
    evidenceLocker: [
      { name: 'trash_left_behind.jpg', type: 'image', size: '1.4 MB', url: '#', previewContent: 'Cleaning Incident: Photograph showing paper soft drink cups, crumpled burger wrappers, and wet soda stains on the right side passenger seat fabric.' }
    ]
  },
];
