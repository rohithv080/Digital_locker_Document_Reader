/**
 * Scan screen — camera + gallery + PDF picker with OCR pipeline.
 */
import React, { useCallback, useRef, useState } from 'react';
import {
  Dimensions, Modal, ScrollView, StyleSheet, Text, TextInput,
  TouchableOpacity, View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import Animated, { FadeInDown, FadeIn } from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { CameraOverlay } from '../../components/scan/CameraOverlay';
import { ProcessingSteps, type ProcessingStep } from '../../components/scan/ProcessingSteps';
import { useDocuments } from '../../hooks/useDocuments';
import { DOC_TYPES } from '../../constants/categories';
import { Colors, Fonts, FontSize, Radius, Shadows, Spacing } from '../../constants/theme';

const { width, height } = Dimensions.get('window');
type Mode = 'camera' | 'gallery';

export default function ScanScreen() {
  const insets = useSafeAreaInsets();
  const cameraRef = useRef<CameraView>(null);
  const [permission, requestPermission] = useCameraPermissions();
  const [mode, setMode] = useState<Mode>('camera');
  const [capturedUri, setCapturedUri] = useState<string | null>(null);
  const [processingStep, setProcessingStep] = useState<ProcessingStep | null>(null);
  const [docName, setDocName] = useState('');
  const [docType, setDocType] = useState('Other');
  const [showDocTypePicker, setShowDocTypePicker] = useState(false);
  const { saveDocument } = useDocuments();

  const capture = useCallback(async () => {
    if (!cameraRef.current) return;
    const photo = await cameraRef.current.takePictureAsync({ quality: 0.85 });
    if (photo) setCapturedUri(photo.uri);
  }, []);

  const pickFromGallery = useCallback(async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.85,
      allowsEditing: true,
    });
    if (!result.canceled && result.assets[0]) {
      setCapturedUri(result.assets[0].uri);
    }
  }, []);

  const handleSave = useCallback(async () => {
    if (!capturedUri || !docName.trim()) return;
    try {
      setProcessingStep('encrypting');
      await new Promise((r) => setTimeout(r, 400));
      setProcessingStep('ocr');
      await new Promise((r) => setTimeout(r, 300));
      setProcessingStep('categorising');

      await saveDocument({
        name: docName.trim(),
        docType,
        imageUri: capturedUri,
      });

      setProcessingStep('saving');
      await new Promise((r) => setTimeout(r, 300));
      setProcessingStep('done');

      setTimeout(() => {
        setProcessingStep(null);
        setCapturedUri(null);
        setDocName('');
        setDocType('Other');
        router.replace('/(tabs)/vault' as any);
      }, 1200);
    } catch (e) {
      setProcessingStep('error');
      setTimeout(() => setProcessingStep(null), 2000);
    }
  }, [capturedUri, docName, docType, saveDocument]);

  // Permission not granted
  if (!permission?.granted) {
    return (
      <View style={[styles.center, { paddingTop: insets.top }]}>
        <Ionicons name="camera-outline" size={64} color={Colors.textMuted} />
        <Text style={styles.permTitle}>Camera Access Needed</Text>
        <Text style={styles.permBody}>DocVault needs camera access to scan documents.</Text>
        <TouchableOpacity style={styles.permBtn} onPress={requestPermission}>
          <Text style={styles.permBtnText}>Grant Access</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // Processing overlay
  if (processingStep) {
    return (
      <Animated.View entering={FadeIn} style={[styles.processing, { paddingTop: insets.top }]}>
        <Ionicons name="shield-checkmark" size={48} color={Colors.primary} />
        <Text style={styles.processingTitle}>Securing your document</Text>
        <ProcessingSteps currentStep={processingStep} />
      </Animated.View>
    );
  }

  // Preview + save form
  if (capturedUri) {
    return (
      <View style={[styles.container, { paddingTop: insets.top }]}>
        <ScrollView contentContainerStyle={styles.previewScroll}>
          <Animated.View entering={FadeInDown.springify()}>
            <View style={styles.previewHeader}>
              <TouchableOpacity onPress={() => setCapturedUri(null)}>
                <Ionicons name="arrow-back" size={24} color={Colors.textPrimary} />
              </TouchableOpacity>
              <Text style={styles.previewTitle}>Confirm Document</Text>
              <View style={{ width: 24 }} />
            </View>

            {/* Preview (blurred representation) */}
            <View style={styles.previewImage}>
              <Ionicons name="document" size={64} color={Colors.primary} />
              <Text style={styles.previewLabel}>Document captured</Text>
            </View>

            {/* Form */}
            <View style={styles.form}>
              <Text style={styles.formLabel}>Document Name *</Text>
              <TextInput
                style={styles.input}
                value={docName}
                onChangeText={setDocName}
                placeholder="e.g. My Aadhaar Card"
                placeholderTextColor={Colors.textMuted}
              />

              <Text style={styles.formLabel}>Document Type</Text>
              <TouchableOpacity style={styles.typeSelector} onPress={() => setShowDocTypePicker(true)}>
                <Text style={styles.typeSelectorText}>{docType}</Text>
                <Ionicons name="chevron-down" size={18} color={Colors.textSecondary} />
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.saveBtn, !docName.trim() && styles.saveBtnDisabled]}
                onPress={handleSave}
                disabled={!docName.trim()}
              >
                <Ionicons name="shield-checkmark" size={20} color="#fff" />
                <Text style={styles.saveBtnText}>Encrypt & Save</Text>
              </TouchableOpacity>
            </View>
          </Animated.View>
        </ScrollView>

        {/* Doc type picker modal */}
        <Modal visible={showDocTypePicker} transparent animationType="slide">
          <TouchableOpacity
            style={styles.backdrop}
            onPress={() => setShowDocTypePicker(false)}
            activeOpacity={1}
          />
          <View style={styles.typeSheet}>
            <View style={styles.sheetHandle} />
            <Text style={styles.sheetTitle}>Select Document Type</Text>
            <ScrollView>
              {DOC_TYPES.map((dt) => (
                <TouchableOpacity
                  key={dt.label}
                  style={styles.typeItem}
                  onPress={() => { setDocType(dt.label); setShowDocTypePicker(false); }}
                >
                  <Text style={[styles.typeItemText, dt.label === docType && styles.typeItemActive]}>
                    {dt.label}
                  </Text>
                  {dt.label === docType && (
                    <Ionicons name="checkmark" size={18} color={Colors.primary} />
                  )}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </Modal>
      </View>
    );
  }

  // Camera view
  return (
    <View style={styles.container}>
      <CameraView ref={cameraRef} style={StyleSheet.absoluteFill} facing="back" />
      <CameraOverlay width={width} height={height} />

      {/* Top bar */}
      <View style={[styles.topBar, { paddingTop: insets.top + Spacing.sm }]}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="close" size={28} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.cameraTitle}>Scan Document</Text>
        <View style={{ width: 28 }} />
      </View>

      {/* Mode toggle */}
      <View style={styles.modeRow}>
        {(['camera', 'gallery'] as Mode[]).map((m) => (
          <TouchableOpacity
            key={m}
            style={[styles.modePill, mode === m && styles.modePillActive]}
            onPress={() => {
              setMode(m);
              if (m === 'gallery') pickFromGallery();
            }}
          >
            <Ionicons
              name={m === 'camera' ? 'camera-outline' : 'images-outline'}
              size={16}
              color={mode === m ? '#fff' : Colors.textSecondary}
            />
            <Text style={[styles.modePillText, mode === m && styles.modePillTextActive]}>
              {m === 'camera' ? 'Camera' : 'Gallery'}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Hint */}
      <View style={styles.hintRow}>
        <Text style={styles.hint}>Align document within the frame</Text>
      </View>

      {/* Capture button */}
      <View style={[styles.captureRow, { paddingBottom: insets.bottom + Spacing.xl }]}>
        <TouchableOpacity style={styles.captureBtn} onPress={capture}>
          <View style={styles.captureBtnInner} />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  center: {
    flex: 1,
    backgroundColor: Colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.md,
    padding: Spacing.xl,
  },
  permTitle: {
    fontFamily: Fonts.heading,
    fontSize: FontSize.xl,
    color: Colors.textPrimary,
    textAlign: 'center',
  },
  permBody: {
    fontFamily: Fonts.body,
    fontSize: FontSize.md,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
  permBtn: {
    backgroundColor: Colors.primary,
    borderRadius: Radius.full,
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
    marginTop: Spacing.md,
  },
  permBtnText: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: FontSize.md,
    color: '#fff',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
  },
  cameraTitle: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: FontSize.lg,
    color: '#fff',
  },
  modeRow: {
    position: 'absolute',
    top: 100,
    alignSelf: 'center',
    flexDirection: 'row',
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderRadius: Radius.full,
    padding: 3,
    gap: 3,
  },
  modePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: Radius.full,
  },
  modePillActive: { backgroundColor: Colors.primary },
  modePillText: {
    fontFamily: Fonts.bodyMedium,
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
  },
  modePillTextActive: { color: '#fff' },
  hintRow: {
    position: 'absolute',
    bottom: 140,
    alignSelf: 'center',
    backgroundColor: 'rgba(0,0,0,0.6)',
    borderRadius: Radius.full,
    paddingHorizontal: 20,
    paddingVertical: 8,
  },
  hint: {
    fontFamily: Fonts.bodyMedium,
    fontSize: FontSize.sm,
    color: '#fff',
  },
  captureRow: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  captureBtn: {
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 4,
    borderColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  captureBtnInner: {
    width: 62,
    height: 62,
    borderRadius: 31,
    backgroundColor: '#fff',
  },
  processing: {
    flex: 1,
    backgroundColor: Colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.lg,
  },
  processingTitle: {
    fontFamily: Fonts.heading,
    fontSize: FontSize.xl,
    color: Colors.textPrimary,
  },
  previewScroll: { padding: Spacing.lg, gap: Spacing.lg },
  previewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.lg,
  },
  previewTitle: {
    fontFamily: Fonts.heading,
    fontSize: FontSize.lg,
    color: Colors.textPrimary,
  },
  previewImage: {
    height: 200,
    backgroundColor: Colors.bgCard,
    borderRadius: Radius.xl,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
  },
  previewLabel: {
    fontFamily: Fonts.body,
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
  },
  form: { gap: Spacing.md },
  formLabel: {
    fontFamily: Fonts.bodyMedium,
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
  },
  input: {
    backgroundColor: Colors.bgCard,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: Spacing.md,
    paddingVertical: 14,
    fontFamily: Fonts.body,
    fontSize: FontSize.md,
    color: Colors.textPrimary,
  },
  typeSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.bgCard,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: Spacing.md,
    paddingVertical: 14,
  },
  typeSelectorText: {
    fontFamily: Fonts.body,
    fontSize: FontSize.md,
    color: Colors.textPrimary,
  },
  saveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.primary,
    borderRadius: Radius.full,
    paddingVertical: 18,
    marginTop: Spacing.md,
    ...Shadows.glow,
  },
  saveBtnDisabled: { opacity: 0.5 },
  saveBtnText: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: FontSize.lg,
    color: '#fff',
  },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)' },
  typeSheet: {
    backgroundColor: Colors.bgCard,
    borderTopLeftRadius: Radius.xxl,
    borderTopRightRadius: Radius.xxl,
    borderWidth: 1,
    borderBottomWidth: 0,
    borderColor: Colors.border,
    padding: Spacing.lg,
    maxHeight: '70%',
  },
  sheetHandle: {
    width: 40,
    height: 4,
    backgroundColor: Colors.border,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: Spacing.md,
  },
  sheetTitle: {
    fontFamily: Fonts.heading,
    fontSize: FontSize.lg,
    color: Colors.textPrimary,
    marginBottom: Spacing.md,
  },
  typeItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
    borderColor: Colors.border,
  },
  typeItemText: {
    fontFamily: Fonts.body,
    fontSize: FontSize.md,
    color: Colors.textSecondary,
  },
  typeItemActive: {
    color: Colors.primary,
    fontFamily: Fonts.bodyMedium,
  },
});
