import { useCallback, useState } from 'react';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { scanDocumentPages } from './scannerAdapter';
import { MAX_DOCUMENT_PAGES, type DocumentPage } from './types';
import { useUiLanguage } from '../localization/UiLanguageContext';

export function useDocumentScannerCapture(existingPageCount: number, pageLimit = MAX_DOCUMENT_PAGES) {
  const { t } = useUiLanguage();
  const [permission, requestPermission] = useCameraPermissions();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  const scan = useCallback(async (overrideExistingPageCount = existingPageCount): Promise<DocumentPage[]> => {
    setBusy(true);
    setError(undefined);

    try {
      let granted = permission?.granted === true;
      if (!granted) {
        const permissionResult = await requestPermission();
        granted = permissionResult.granted;
      }

      if (!granted) {
        setError(t('cameraAccessNeeded'));
        return [];
      }

      if (!CameraView.isDocumentScannerAvailable) {
        setError(t('scannerUnavailable'));
        return [];
      }

      return await scanDocumentPages(
        { scanDocumentAsync: () => CameraView.scanDocumentAsync({ requestPdf: false, quality: 0.85 }) },
        overrideExistingPageCount,
        new Date().toISOString(),
        pageLimit,
      );
    } catch {
      setError(t('scannerFailed'));
      return [];
    } finally {
      setBusy(false);
    }
  }, [existingPageCount, pageLimit, permission?.granted, requestPermission, t]);

  return { busy, error, scan, clearError: () => setError(undefined) };
}
