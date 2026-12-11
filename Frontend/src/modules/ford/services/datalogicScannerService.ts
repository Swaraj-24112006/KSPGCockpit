import {
  DatalogicScanEvent,
  DatalogicScannerSettings,
  DatalogicConnectionMode
} from '../types';
import { parseDatalogicBarcode } from './datalogicParser';
import { playScanBeep } from '../utils/qrUtils';

export type ScanHandler = (scan: DatalogicScanEvent) => boolean | void;

interface RegisteredSubscriber {
  id: string;
  handler: ScanHandler;
  priority: number; // Higher number = higher priority (e.g., Modals: 100, Pages: 10, Global: 0)
}

export class DatalogicGryphonScannerService {
  private static instance: DatalogicGryphonScannerService | null = null;

  // Settings
  private settings: DatalogicScannerSettings = {
    enabled: true,
    stripAimId: true,
    parseStructuredData: true,
    audioFeedback: true,
    greenSpotVisual: true,
    interCharThresholdMs: 45, // ms between keys to qualify as hardware burst
    minBarcodeLength: 3,
    autoRouteByStation: true
  };

  // Keyboard Wedge state
  private buffer: string = '';
  private keyTimestamps: number[] = [];
  private wedgeTimer: any = null;
  private isListening: boolean = false;

  // Web Serial Port state
  private serialPort: any = null;
  private serialReader: any = null;
  private isSerialReading: boolean = false;

  // Subscribers
  private subscribers: RegisteredSubscriber[] = [];
  private lastScanEvent: DatalogicScanEvent | null = null;
  private scanHistory: DatalogicScanEvent[] = [];

  // Green Spot & Status change listeners
  private greenSpotListeners: ((event: DatalogicScanEvent) => void)[] = [];
  private statusListeners: (() => void)[] = [];

  private constructor() {
    this.initKeyboardWedge();
  }

  public static getInstance(): DatalogicGryphonScannerService {
    if (!DatalogicGryphonScannerService.instance) {
      DatalogicGryphonScannerService.instance = new DatalogicGryphonScannerService();
    }
    return DatalogicGryphonScannerService.instance;
  }

  public getSettings(): DatalogicScannerSettings {
    return { ...this.settings };
  }

  public updateSettings(partial: Partial<DatalogicScannerSettings>) {
    this.settings = { ...this.settings, ...partial };
    this.notifyStatusChange();
  }

  public getLastScan(): DatalogicScanEvent | null {
    return this.lastScanEvent;
  }

  public getScanHistory(): DatalogicScanEvent[] {
    return [...this.scanHistory];
  }

  public isWebSerialSupported(): boolean {
    return typeof navigator !== 'undefined' && 'serial' in navigator;
  }

  public isWebSerialConnected(): boolean {
    return !!this.serialPort && this.isSerialReading;
  }

  /**
   * Subscribe a scan handler. Returns unsubscribe function.
   */
  public subscribe(handler: ScanHandler, priority: number = 0): () => void {
    const id = `sub_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    this.subscribers.push({ id, handler, priority });
    // Sort descending by priority
    this.subscribers.sort((a, b) => b.priority - a.priority);

    return () => {
      this.subscribers = this.subscribers.filter((s) => s.id !== id);
    };
  }

  /**
   * Register a callback for visual "Green Spot" events
   */
  public onGreenSpot(callback: (event: DatalogicScanEvent) => void): () => void {
    this.greenSpotListeners.push(callback);
    return () => {
      this.greenSpotListeners = this.greenSpotListeners.filter((cb) => cb !== callback);
    };
  }

  /**
   * Register a callback for status changes (e.g. Serial connection/disconnection)
   */
  public onStatusChange(callback: () => void): () => void {
    this.statusListeners.push(callback);
    return () => {
      this.statusListeners = this.statusListeners.filter((cb) => cb !== callback);
    };
  }

  private notifyStatusChange() {
    this.statusListeners.forEach((cb) => {
      try {
        cb();
      } catch (e) {
        console.error('Error in status change callback:', e);
      }
    });
  }

  // ---------------------------------------------------------------------------
  // KEYBOARD WEDGE ENGINE (USB HID MODE)
  // ---------------------------------------------------------------------------
  private initKeyboardWedge() {
    if (typeof window === 'undefined' || this.isListening) return;

    window.addEventListener('keydown', this.handleKeyDown, true);
    this.isListening = true;
  }

  public destroy() {
    if (typeof window !== 'undefined' && this.isListening) {
      window.removeEventListener('keydown', this.handleKeyDown, true);
      this.isListening = false;
    }
    this.disconnectWebSerial();
  }

  private handleKeyDown = (event: KeyboardEvent) => {
    if (!this.settings.enabled) return;
    // Do not intercept keystrokes when no module views/subscribers are mounted (monolith safety)
    if (this.subscribers.length === 0 && this.greenSpotListeners.length === 0) return;

    const now = performance.now();
    const key = event.key;

    // Guard: key may be undefined in certain browser/extension contexts
    if (!key) return;

    // Ignore non-character navigation keys (unless Enter or Tab which are standard Datalogic terminators)
    if (
      key.length > 1 &&
      key !== 'Enter' &&
      key !== 'Tab'
    ) {
      return;
    }

    // Measure latency between keystrokes to detect hardware burst
    if (this.keyTimestamps.length > 0) {
      const lastKeyTime = this.keyTimestamps[this.keyTimestamps.length - 1];
      const delta = now - lastKeyTime;

      // If delay between keys exceeded hardware burst threshold, reset buffer
      if (delta > this.settings.interCharThresholdMs * 3.5) {
        this.buffer = '';
        this.keyTimestamps = [];
      }
    }

    if (this.wedgeTimer) {
      clearTimeout(this.wedgeTimer);
      this.wedgeTimer = null;
    }

    // Check for Datalogic scanner terminator (Enter or Tab)
    if (key === 'Enter' || key === 'Tab') {
      if (this.buffer.length >= this.settings.minBarcodeLength) {
        // Calculate average inter-key latency
        let totalDelta = 0;
        for (let i = 1; i < this.keyTimestamps.length; i++) {
          totalDelta += this.keyTimestamps[i] - this.keyTimestamps[i - 1];
        }
        const avgLatency =
          this.keyTimestamps.length > 1
            ? totalDelta / (this.keyTimestamps.length - 1)
            : 0;

        // Verify that this was indeed a hardware barcode burst (< threshold) or minimum length
        const isHardwareBurst =
          avgLatency <= this.settings.interCharThresholdMs ||
          this.buffer.startsWith(']') || // AIM ID prefix
          this.buffer.startsWith('BOX-') ||
          this.buffer.startsWith('FG-') ||
          this.buffer.startsWith('{');

        if (isHardwareBurst) {
          // Hardware scan confirmed!
          event.preventDefault();
          event.stopPropagation();

          // If focused on an input element, clean up any injected text
          const target = event.target as HTMLElement | null;
          if (
            target &&
            (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')
          ) {
            const inputEl = target as HTMLInputElement;
            // If the input was specifically the hardware buffer input, let it be handled,
            // otherwise clear partial text injected by the wedge
            if (inputEl.dataset.datalogicScannerInput !== 'true') {
              const currentVal = inputEl.value;
              if (currentVal.endsWith(this.buffer)) {
                inputEl.value = currentVal.substring(
                  0,
                  currentVal.length - this.buffer.length
                );
              }
            }
          }

          this.processBarcode(this.buffer, 'wedge', avgLatency);
          this.buffer = '';
          this.keyTimestamps = [];
          return;
        }
      }

      // Reset buffer if not qualifying
      this.buffer = '';
      this.keyTimestamps = [];
      return;
    }

    // Normal printable character: accumulate
    if (key.length === 1) {
      this.buffer += key;
      this.keyTimestamps.push(now);

      // Auto-flush timeout if no terminator arrives within 150ms
      this.wedgeTimer = setTimeout(() => {
        this.buffer = '';
        this.keyTimestamps = [];
      }, 150);
    }
  };

  // ---------------------------------------------------------------------------
  // WEB SERIAL ENGINE (USB-COM / CDC-ACM MODE)
  // ---------------------------------------------------------------------------
  public async connectWebSerial(baudRate: number = 9600): Promise<boolean> {
    if (!this.isWebSerialSupported()) {
      throw new Error('Web Serial API is not supported in this browser. Please use Chrome, Edge, or Opera.');
    }

    try {
      const navSerial = (navigator as any).serial;
      // Request serial port from user
      this.serialPort = await navSerial.requestPort({
        filters: [
          { usbVendorId: 0x05f9 } // Datalogic S.p.A. Vendor ID
        ]
      }).catch(async () => {
        // Fallback: prompt for any serial port if specific vendor filter is not matched
        return await navSerial.requestPort();
      });

      if (!this.serialPort) return false;

      await this.serialPort.open({ baudRate });
      this.startSerialReadLoop();
      this.notifyStatusChange();
      return true;
    } catch (err) {
      console.error('Failed to open Web Serial port for Datalogic scanner:', err);
      this.serialPort = null;
      this.notifyStatusChange();
      throw err;
    }
  }

  public async disconnectWebSerial(): Promise<void> {
    this.isSerialReading = false;
    if (this.serialReader) {
      try {
        await this.serialReader.cancel();
      } catch {}
      this.serialReader = null;
    }
    if (this.serialPort) {
      try {
        await this.serialPort.close();
      } catch {}
      this.serialPort = null;
    }
    this.notifyStatusChange();
  }

  private async startSerialReadLoop() {
    if (!this.serialPort || !this.serialPort.readable) return;
    this.isSerialReading = true;

    try {
      const textDecoder = new TextDecoderStream();
      this.serialPort.readable.pipeTo(textDecoder.writable).catch(() => {});
      this.serialReader = textDecoder.readable.getReader();

      let serialBuffer = '';

      while (this.isSerialReading) {
        const { value, done } = await this.serialReader.read();
        if (done) break;
        if (value) {
          serialBuffer += value;
          // Check for line terminators (CR or LF)
          if (serialBuffer.includes('\r') || serialBuffer.includes('\n')) {
            const lines = serialBuffer.split(/[\r\n]+/);
            // Process all completed lines except the last trailing partial fragment
            for (let i = 0; i < lines.length - 1; i++) {
              const line = lines[i].trim();
              if (line.length >= this.settings.minBarcodeLength) {
                this.processBarcode(line, 'webserial');
              }
            }
            serialBuffer = lines[lines.length - 1];
          }
        }
      }
    } catch (err) {
      if (this.isSerialReading) {
        console.warn('Web Serial stream closed or error:', err);
      }
    } finally {
      this.isSerialReading = false;
      this.notifyStatusChange();
    }
  }

  // ---------------------------------------------------------------------------
  // PROCESS, NORMALIZE, FEEDBACK, & ROUTE
  // ---------------------------------------------------------------------------
  public processBarcode(
    rawInput: string,
    source: DatalogicConnectionMode = 'wedge',
    avgLatency?: number
  ): DatalogicScanEvent {
    const scanEvent = parseDatalogicBarcode(rawInput, {
      stripAimId: this.settings.stripAimId,
      parseStructuredData: this.settings.parseStructuredData,
      source,
      interKeyLatencyAvg: avgLatency
    });

    this.lastScanEvent = scanEvent;
    this.scanHistory.unshift(scanEvent);
    if (this.scanHistory.length > 50) {
      this.scanHistory.pop();
    }

    // Trigger visual "Green Spot" feedback
    if (this.settings.greenSpotVisual) {
      this.greenSpotListeners.forEach((cb) => {
        try {
          cb(scanEvent);
        } catch (e) {
          console.error('Error in green spot callback:', e);
        }
      });
    }

    // Play Datalogic Good-Read Beep
    if (this.settings.audioFeedback) {
      playScanBeep(true);
    }

    // Dispatch to registered subscribers in priority order
    let handled = false;
    for (const sub of this.subscribers) {
      try {
        const result = sub.handler(scanEvent);
        if (result === true) {
          handled = true;
          break; // Stop propagation if handler marked it handled
        }
      } catch (err) {
        console.error(`Error in scanner subscriber ${sub.id}:`, err);
      }
    }

    if (!handled) {
      // Dispatched globally but not captured by a station or modal handler
      console.log('Datalogic scan processed globally:', scanEvent);
    }

    return scanEvent;
  }

  /**
   * Diagnostic / Testing: Simulate a Datalogic Gryphon 4500 scan
   */
  public simulateScan(
    rawCode: string,
    source: DatalogicConnectionMode = 'simulator'
  ): DatalogicScanEvent {
    return this.processBarcode(rawCode, source, 12.5);
  }

  /**
   * Diagnostic / Testing: Fire synthetic keystrokes rapidly to test hardware burst detector
   */
  public simulateHardwareKeyWedge(code: string): Promise<DatalogicScanEvent> {
    return new Promise((resolve) => {
      let index = 0;
      const chars = (code + '\r').split('');

      const interval = setInterval(() => {
        if (index < chars.length) {
          const char = chars[index++];
          const isEnter = char === '\r';
          const event = new KeyboardEvent('keydown', {
            key: isEnter ? 'Enter' : char,
            code: isEnter ? 'Enter' : `Key${char.toUpperCase()}`,
            bubbles: true,
            cancelable: true
          });
          window.dispatchEvent(event);
        } else {
          clearInterval(interval);
          if (this.lastScanEvent) {
            resolve(this.lastScanEvent);
          } else {
            resolve(this.processBarcode(code, 'simulator', 10));
          }
        }
      }, 10); // 10ms burst interval simulating Datalogic GD4500 high-speed USB wedge
    });
  }
}

