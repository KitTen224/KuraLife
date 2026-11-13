import { useCallback, useState } from 'react';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { scanDocumentPages } from './scannerAdapter';
import { MAX_DOCUMENT_PAGES, type DocumentPage } from './types';

export function useDocumentScannerCapture(existingPageCount: number, pageLimit = MAX_DOCUMENT_PAGES) {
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
        setError('Camera access is needed to scan document pages.');
        return [];
      }

      if (!CameraView.isDocumentScannerAvailable) {
        setError('Document scanning is unavailable on this device. Please retry after checking your camera setup.');
        return [];
      }

      return await scanDocumentPages(
        { scanDocumentAsync: () => CameraView.scanDocumentAsync({ requestPdf: false, quality: 0.85 }) },
        overrideExistingPageCount,
        new Date().toISOString(),
        pageLimit,
      );
    } catch {
      setError('Document scanning failed. Please retry.');
      return [];
    } finally {
      setBusy(false);
    }
  }, [existingPageCount, pageLimit, permission?.granted, requestPermission]);

  return { busy, error, scan, clearError: () => setError(undefined) };
}
