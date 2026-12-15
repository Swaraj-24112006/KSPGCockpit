export async function dataUriToPngBlob(dataUri: string): Promise<Blob> {
  return new Promise((resolve) => {
    if (dataUri.startsWith('data:image/png') || dataUri.startsWith('data:image/jpeg') || dataUri.startsWith('data:image/webp')) {
      try {
        fetch(dataUri).then(r => r.blob()).then(blob => {
          if (blob && blob.size > 0) resolve(blob);
          else rasterize();
        }).catch(() => rasterize());
        return;
      } catch {
        rasterize();
        return;
      }
    }

    rasterize();

    function rasterize() {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        try {
          const canvas = document.createElement('canvas');
          canvas.width = img.naturalWidth || 400;
          canvas.height = img.naturalHeight || 250;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            canvas.toBlob(blob => {
              if (blob) resolve(blob);
              else fetch(dataUri).then(r => r.blob()).then(resolve).catch(() => resolve(new Blob([], { type: 'image/png' })));
            }, 'image/png');
            return;
          }
        } catch {}
        fetch(dataUri).then(r => r.blob()).then(resolve).catch(() => resolve(new Blob([], { type: 'image/png' })));
      };
      img.onerror = () => {
        fetch(dataUri).then(r => r.blob()).then(resolve).catch(() => resolve(new Blob([], { type: 'image/png' })));
      };
      img.src = dataUri;
    }
  });
}

export const presetRedFlagImages = {
  torqueDefectBefore: `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="400" height="250" viewBox="0 0 400 250"><rect width="100%" height="100%" fill="rgb(255,241,242)"/><g stroke="rgb(225,29,72)" stroke-width="2" fill="none"><circle cx="200" cy="110" r="45" stroke-dasharray="6,4" stroke-width="3"/><path d="M170,110 L230,110 M200,80 L200,140" stroke-width="3"/><path d="M180,90 L220,130" stroke-width="4"/><polygon points="200,60 215,85 185,85" fill="rgb(225,29,72)"/></g><text x="200" y="195" font-family="sans-serif" font-weight="bold" font-size="13" fill="rgb(190,18,60)" text-anchor="middle">TORQUE CALIBRATION SLIPPED (12.4 Nm vs 18 Nm)</text><rect x="15" y="15" width="165" height="24" rx="4" fill="rgb(225,29,72)"/><text x="97" y="31" font-family="sans-serif" font-weight="bold" font-size="10" fill="white" text-anchor="middle">INITIATOR: POINT OF DEFECT</text></svg>`,
  torqueDefectAfter: `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="400" height="250" viewBox="0 0 400 250"><rect width="100%" height="100%" fill="rgb(240,253,244)"/><g stroke="rgb(22,163,74)" stroke-width="2" fill="none"><circle cx="200" cy="110" r="45" stroke="rgb(22,163,74)" stroke-width="4"/><circle cx="200" cy="110" r="15" fill="rgb(134,239,172)"/><path d="M192,110 L198,116 L210,102" stroke-width="4" stroke="rgb(21,128,61)"/></g><text x="200" y="195" font-family="sans-serif" font-weight="bold" font-size="13" fill="rgb(21,128,61)" text-anchor="middle">TARGET PERSON: RE-CALIBRATED &amp; LOT QUARANTINED</text><rect x="15" y="15" width="185" height="24" rx="4" fill="rgb(22,163,74)"/><text x="107" y="31" font-family="sans-serif" font-weight="bold" font-size="10" fill="white" text-anchor="middle">TARGET: CONTAINMENT PHOTO</text></svg>`,
  leakBefore: `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="400" height="250" viewBox="0 0 400 250"><rect width="100%" height="100%" fill="rgb(254,242,242)"/><g stroke="rgb(220,38,38)" stroke-width="3" fill="none"><path d="M120,150 L280,150 M160,150 L160,80 L240,80 L240,150" stroke-width="4"/><path d="M190,155 Q200,185 200,200 Q200,215 190,225" stroke="rgb(239,68,68)" stroke-width="4"/></g><text x="200" y="225" font-family="sans-serif" font-weight="bold" font-size="13" fill="rgb(185,28,28)" text-anchor="middle">HYDRAULIC OIL LEAK AT SEAL FLANGE</text><rect x="15" y="15" width="165" height="24" rx="4" fill="rgb(220,38,38)"/><text x="97" y="31" font-family="sans-serif" font-weight="bold" font-size="10" fill="white" text-anchor="middle">INITIATOR: POINT OF DEFECT</text></svg>`,
  leakAfter: `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="400" height="250" viewBox="0 0 400 250"><rect width="100%" height="100%" fill="rgb(240,253,244)"/><g stroke="rgb(22,163,74)" stroke-width="3" fill="none"><path d="M120,150 L280,150 M160,150 L160,80 L240,80 L240,150" stroke-width="4"/><circle cx="200" cy="115" r="16" fill="rgb(134,239,172)" stroke="rgb(22,163,74)"/><path d="M194,115 L198,119 L208,109" stroke-width="3" stroke="rgb(21,128,61)"/></g><text x="200" y="225" font-family="sans-serif" font-weight="bold" font-size="13" fill="rgb(21,128,61)" text-anchor="middle">NEW VITON O-RING INSTALLED &amp; ZERO LEAK VERIFIED</text><rect x="15" y="15" width="185" height="24" rx="4" fill="rgb(22,163,74)"/><text x="107" y="31" font-family="sans-serif" font-weight="bold" font-size="10" fill="white" text-anchor="middle">TARGET: CONTAINMENT PHOTO</text></svg>`,
  genericBefore: `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="400" height="250" viewBox="0 0 400 250"><rect width="100%" height="100%" fill="rgb(255,241,242)"/><rect x="50" y="50" width="300" height="150" rx="8" fill="none" stroke="rgb(244,63,94)" stroke-width="2" stroke-dasharray="6,6"/><circle cx="200" cy="120" r="30" fill="rgb(254,205,211)"/><path d="M185,120 L215,120 M200,105 L200,135" stroke="rgb(225,29,72)" stroke-width="4"/><text x="200" y="170" font-family="sans-serif" font-size="12" fill="rgb(190,18,60)" text-anchor="middle">POINT-OF-DEFECT PHOTO (BY INITIATOR)</text></svg>`,
  genericAfter: `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="400" height="250" viewBox="0 0 400 250"><rect width="100%" height="100%" fill="rgb(240,253,244)"/><rect x="50" y="50" width="300" height="150" rx="8" fill="none" stroke="rgb(134,239,172)" stroke-width="2" stroke-dasharray="6,6"/><circle cx="200" cy="120" r="30" fill="rgb(187,247,208)"/><path d="M185,120 L215,120 M200,105 L200,135" stroke="rgb(22,163,74)" stroke-width="4"/><text x="200" y="170" font-family="sans-serif" font-size="12" fill="rgb(21,128,61)" text-anchor="middle">CONTAINMENT PHOTO (BY TARGET PERSON)</text></svg>`
};

export function computeTimeGapLabel(raisedTs?: string, containmentTs?: string): string {
  if (!raisedTs || !containmentTs) return 'Pending Target Containment';
  const d1 = new Date(raisedTs.replace(' ', 'T'));
  const d2 = new Date(containmentTs.replace(' ', 'T'));
  if (isNaN(d1.getTime()) || isNaN(d2.getTime())) {
    return 'Pending';
  }
  const diffMs = Math.max(0, d2.getTime() - d1.getTime());
  const totalMins = Math.round(diffMs / 60000);
  if (totalMins === 0) return '< 1 min';
  const hrs = Math.floor(totalMins / 60);
  const mins = totalMins % 60;
  if (hrs > 0) {
    return `${hrs}h ${mins}m gap`;
  }
  return `${mins} mins gap`;
}
