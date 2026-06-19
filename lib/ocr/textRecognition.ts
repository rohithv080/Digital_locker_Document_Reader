/**
 * On-device OCR using @react-native-ml-kit/text-recognition.
 * Falls back gracefully if ML Kit is unavailable.
 */

export async function extractTextFromImage(imageUri: string): Promise<string> {
  try {
    // Dynamic import to handle environments where ML Kit isn't available
    const TextRecognition = (await import('@react-native-ml-kit/text-recognition')).default;
    const result = await TextRecognition.recognize(imageUri);
    return result.blocks.map((b: { text: string }) => b.text).join('\n');
  } catch (error) {
    console.warn('ML Kit OCR unavailable:', error);
    return '';
  }
}
