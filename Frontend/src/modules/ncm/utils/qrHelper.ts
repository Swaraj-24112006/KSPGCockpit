import QRCode from 'qrcode';

export async function generateQrDataUrl(text: string): Promise<string> {
  try {
    return await QRCode.toDataURL(text, {
      errorCorrectionLevel: 'M',
      margin: 1,
      width: 240,
      color: {
        dark: '#0f172a', // design-guard-allow qrcode canvas requires literal hex colors
        light: '#ffffff', // design-guard-allow qrcode canvas requires literal hex colors
      },
    });
  } catch (err) {
    console.error('Failed to generate QR code', err);
    return '';
  }
}
