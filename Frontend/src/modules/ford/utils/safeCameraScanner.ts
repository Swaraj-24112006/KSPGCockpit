import { Html5Qrcode, Html5QrcodeCameraScanConfig, Html5QrcodeScannerState } from 'html5-qrcode';

export type ScanSuccessCallback = (decodedText: string) => void;

/**
 * SafeCameraScanner prevents race conditions and crashes in html5-qrcode:
 * - Prevents "Cannot transition to a new state, already under transition"
 * - Serializes start() and stop() so they never overlap
 * - Queues stop() if requested while start() is initializing the camera
 * - Re-uses or cleanly recreates instances to avoid DOM/state corruption
 */
export class SafeCameraScanner {
  private elementId: string;
  private scanner: Html5Qrcode | null = null;
  private isStarting = false;
  private isStopping = false;
  private stopRequested = false;
  private currentStopPromise: Promise<void> | null = null;
  private activeFacingMode: 'environment' | 'user' = 'environment';

  constructor(elementId: string) {
    this.elementId = elementId;
  }

  public get isRunning(): boolean {
    if (!this.scanner) return false;
    try {
      return this.scanner.getState() === Html5QrcodeScannerState.SCANNING;
    } catch {
      return false;
    }
  }

  /**
   * Safely start the camera scanner.
   * If a previous session is stopping, waits for it.
   * If fallbackToUserOnFail is true, cleanly creates a fresh instance for user camera if environment fails.
   */
  public async start(
    facingMode: 'environment' | 'user',
    config: Html5QrcodeCameraScanConfig,
    onScan: ScanSuccessCallback,
    fallbackToUserOnFail = true
  ): Promise<boolean> {
    this.stopRequested = false;
    this.activeFacingMode = facingMode;

    // Ensure any ongoing stop completes first
    if (this.currentStopPromise) {
      await this.currentStopPromise.catch(() => {});
    }

    // If already running or starting, stop cleanly first
    if (this.scanner || this.isStarting) {
      await this.stop();
    }

    if (this.stopRequested) {
      return false;
    }

    const container = document.getElementById(this.elementId);
    if (!container) {
      console.warn(`[SafeCameraScanner] Element #${this.elementId} not found in DOM.`);
      return false;
    }

    this.isStarting = true;

    try {
      const instance = new Html5Qrcode(this.elementId);
      this.scanner = instance;

      await instance.start(
        { facingMode },
        config,
        (decodedText) => {
          if (!this.stopRequested) {
            onScan(decodedText);
          }
        },
        () => {
          // ignore scan attempt errors (normal frame noise)
        }
      );

      this.isStarting = false;

      // If stop was requested while camera was initializing
      if (this.stopRequested) {
        await this.stop();
        return false;
      }

      return true;
    } catch (err) {
      this.isStarting = false;
      await this.cleanupInstance();

      if (this.stopRequested) {
        return false;
      }

      // Try fallback to front/user camera if rear/environment failed
      if (fallbackToUserOnFail && facingMode === 'environment') {
        console.warn('[SafeCameraScanner] Environment camera failed, trying fallback to user camera:', err);
        return this.start('user', config, onScan, false);
      }

      throw err;
    }
  }

  /**
   * Safely stop the camera.
   * If start() is in progress, flags stopRequested so it stops immediately upon start completion.
   * Never calls instance.stop() concurrently.
   */
  public async stop(): Promise<void> {
    this.stopRequested = true;

    if (this.currentStopPromise) {
      return this.currentStopPromise;
    }

    this.currentStopPromise = this.internalStop();
    try {
      await this.currentStopPromise;
    } finally {
      this.currentStopPromise = null;
    }
  }

  private async internalStop(): Promise<void> {
    // If starting is in progress, wait for start() to finish its transition
    while (this.isStarting) {
      await new Promise((r) => setTimeout(r, 40));
    }

    const instance = this.scanner;
    if (!instance) {
      return;
    }

    this.isStopping = true;
    try {
      let isScanning = false;
      try {
        isScanning = instance.getState() === Html5QrcodeScannerState.SCANNING;
      } catch {
        isScanning = instance.isScanning;
      }

      if (isScanning) {
        await instance.stop().catch((err) => {
          // Catch and ignore transition error gracefully
          console.warn('[SafeCameraScanner] Notice during stop():', err);
        });
      }

      try {
        instance.clear();
      } catch {
        // ignore clear error
      }
    } catch (e) {
      console.warn('[SafeCameraScanner] Error during stop sequence:', e);
    } finally {
      this.scanner = null;
      this.isStopping = false;
    }
  }

  private async cleanupInstance(): Promise<void> {
    if (this.scanner) {
      try {
        if (this.scanner.isScanning) {
          await this.scanner.stop().catch(() => {});
        }
      } catch {
        // ignore
      }
      try {
        this.scanner.clear();
      } catch {
        // ignore
      }
      this.scanner = null;
    }
  }

  public getFacingMode(): 'environment' | 'user' {
    return this.activeFacingMode;
  }
}
