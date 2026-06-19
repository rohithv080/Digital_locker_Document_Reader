/**
 * Regex-based expiry date extraction for common Indian document formats.
 */

const DATE_PATTERNS: RegExp[] = [
  // "Expiry: 31/12/2025" or "Expires: 31-12-2025"
  /expir[yed\s:]+(\d{2}[\/\-]\d{2}[\/\-]\d{4})/i,
  // "Valid till 31/12/2025"
  /valid\s+(?:till|upto|until|through)[:\s]+(\d{2}[\/\-]\d{2}[\/\-]\d{4})/i,
  // "Date of Expiry: 31 Dec 2025"
  /(?:date\s+of\s+expiry|expiry\s+date)[:\s]+(\d{1,2}\s+\w{3,9}\s+\d{4})/i,
  // "DOE: 31/12/2025"
  /\bDOE[:\s]+(\d{2}[\/\-]\d{2}[\/\-]\d{4})/i,
  // Generic DD/MM/YYYY or DD-MM-YYYY (last resort)
  /(\d{2}[\/\-]\d{2}[\/\-]\d{4})/,
  // "31 December 2025"
  /(\d{1,2}\s+(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+\d{4})/i,
];

const MONTH_MAP: Record<string, string> = {
  jan: '01', january: '01',
  feb: '02', february: '02',
  mar: '03', march: '03',
  apr: '04', april: '04',
  may: '05',
  jun: '06', june: '06',
  jul: '07', july: '07',
  aug: '08', august: '08',
  sep: '09', september: '09',
  oct: '10', october: '10',
  nov: '11', november: '11',
  dec: '12', december: '12',
};

function parseDate(dateStr: string): Date | null {
  // Try DD/MM/YYYY or DD-MM-YYYY
  const dmyMatch = dateStr.match(/(\d{2})[\/\-](\d{2})[\/\-](\d{4})/);
  if (dmyMatch) {
    const [, day, month, year] = dmyMatch;
    const d = new Date(`${year}-${month}-${day}`);
    if (!isNaN(d.getTime())) return d;
  }

  // Try "DD MonthName YYYY"
  const textMatch = dateStr.match(/(\d{1,2})\s+([a-z]+)\s+(\d{4})/i);
  if (textMatch) {
    const [, day, monthName, year] = textMatch;
    const month = MONTH_MAP[monthName.toLowerCase()];
    if (month) {
      const d = new Date(`${year}-${month}-${day.padStart(2, '0')}`);
      if (!isNaN(d.getTime())) return d;
    }
  }

  return null;
}

export function extractExpiryDate(text: string): Date | null {
  for (const pattern of DATE_PATTERNS) {
    const match = text.match(pattern);
    if (match) {
      const candidate = parseDate(match[1]);
      if (candidate && candidate > new Date()) {
        return candidate;
      }
    }
  }
  return null;
}

export function extractIssuedBy(text: string): string | null {
  const patterns = [
    /issued\s+by[:\s]+([A-Z][A-Za-z\s,]{3,40})/i,
    /issuing\s+authority[:\s]+([A-Z][A-Za-z\s,]{3,40})/i,
    /government\s+of\s+(india|[a-z]+)/i,
  ];
  for (const p of patterns) {
    const m = text.match(p);
    if (m) return m[1].trim();
  }
  return null;
}

export function extractDocNumber(text: string): string | null {
  const patterns = [
    // Aadhaar: 1234 5678 9012
    /\b(\d{4}\s\d{4}\s\d{4})\b/,
    // PAN: ABCDE1234F
    /\b([A-Z]{5}\d{4}[A-Z])\b/,
    // Passport: A1234567
    /\b([A-Z]\d{7})\b/,
    // Generic number
    /(?:no\.?|number|#)[:\s]+([A-Z0-9\-\/]{4,20})/i,
  ];
  for (const p of patterns) {
    const m = text.match(p);
    if (m) return m[1].trim();
  }
  return null;
}
