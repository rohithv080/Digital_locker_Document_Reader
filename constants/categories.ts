export type CategoryId = 'identity' | 'finance' | 'vehicle' | 'medical' | 'other';

export interface Category {
  id: CategoryId;
  label: string;
  icon: string;
  color: string;
  description: string;
}

export const CATEGORIES: Category[] = [
  {
    id: 'identity',
    label: 'Identity',
    icon: 'card-outline',
    color: '#6C63FF',
    description: 'IDs, passports, licences',
  },
  {
    id: 'finance',
    label: 'Finance',
    icon: 'wallet-outline',
    color: '#00C896',
    description: 'Bank, insurance, policies',
  },
  {
    id: 'vehicle',
    label: 'Vehicle',
    icon: 'car-outline',
    color: '#FF6B6B',
    description: 'RC, permits, vehicle docs',
  },
  {
    id: 'medical',
    label: 'Medical',
    icon: 'medkit-outline',
    color: '#FFB347',
    description: 'Health, prescriptions',
  },
  {
    id: 'other',
    label: 'Other',
    icon: 'folder-outline',
    color: '#8E8E93',
    description: 'Miscellaneous documents',
  },
];

export const DOC_TYPES = [
  { label: 'Aadhaar Card', category: 'identity' as CategoryId },
  { label: 'PAN Card', category: 'identity' as CategoryId },
  { label: 'Passport', category: 'identity' as CategoryId },
  { label: 'Driving Licence', category: 'identity' as CategoryId },
  { label: 'Voter ID', category: 'identity' as CategoryId },
  { label: 'Vehicle RC', category: 'vehicle' as CategoryId },
  { label: 'Insurance Policy', category: 'finance' as CategoryId },
  { label: 'Bank Passbook', category: 'finance' as CategoryId },
  { label: 'Birth Certificate', category: 'identity' as CategoryId },
  { label: 'Marksheet', category: 'other' as CategoryId },
  { label: 'Rent Agreement', category: 'other' as CategoryId },
  { label: 'Medical Report', category: 'medical' as CategoryId },
  { label: 'Vaccination Card', category: 'medical' as CategoryId },
  { label: 'Other', category: 'other' as CategoryId },
];

export const getCategoryById = (id: string): Category =>
  CATEGORIES.find((c) => c.id === id) ?? CATEGORIES[4];
