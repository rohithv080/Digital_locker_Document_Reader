// Type declarations for @react-native-ml-kit/text-recognition
// This module requires a native build (EAS Build) and is not available in Expo Go.
declare module '@react-native-ml-kit/text-recognition' {
  interface TextBlock {
    text: string;
    lines?: TextLine[];
  }

  interface TextLine {
    text: string;
    elements?: TextElement[];
  }

  interface TextElement {
    text: string;
  }

  interface RecognitionResult {
    text: string;
    blocks: TextBlock[];
  }

  const TextRecognition: {
    recognize(imageUri: string): Promise<RecognitionResult>;
  };

  export default TextRecognition;
}
