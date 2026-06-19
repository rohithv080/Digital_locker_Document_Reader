/**
 * Rule-based document categorisation from OCR text.
 * No LLM, no API — runs entirely on device.
 */
import type { CategoryId } from '../../constants/categories';

const RULES: { category: CategoryId; keywords: string[] }[] = [
  {
    category: 'identity',
    keywords: [
      'aadhaar', 'aadhar', 'pan card', 'permanent account number',
      'passport', 'voter', 'driving licence', 'driving license',
      'uidai', 'election commission', 'motor vehicle',
    ],
  },
  {
    category: 'finance',
    keywords: [
      'bank', 'passbook', 'insurance', 'policy', 'premium', 'statement',
      'account number', 'ifsc', 'nominee', 'sum assured', 'annual premium',
    ],
  },
  {
    category: 'vehicle',
    keywords: [
      'rc book', 'registration certificate', 'vehicle', 'chassis no',
      'engine no', 'registered owner', 'rto', 'transport department',
    ],
  },
  {
    category: 'medical',
    keywords: [
      'hospital', 'prescription', 'blood group', 'vaccination', 'medical',
      'patient', 'diagnosis', 'medicine', 'rx', 'dr.', 'doctor', 'clinic',
    ],
  },
];

export function categoriseDocument(text: string): CategoryId {
  const lower = text.toLowerCase();
  let bestCategory: CategoryId = 'other';
  let bestScore = 0;

  for (const rule of RULES) {
    const score = rule.keywords.filter((k) => lower.includes(k)).length;
    if (score > bestScore) {
      bestScore = score;
      bestCategory = rule.category;
    }
  }
  return bestCategory;
}
