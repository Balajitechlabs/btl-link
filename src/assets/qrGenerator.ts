import qrcode from 'qrcode-generator';

/**
 * Generates a self-contained crisp monochrome QR code SVG string locally on the edge
 * without relying on external QR APIs.
 */
export function generateQrSvg(text: string): string {
  const qr = qrcode(0, 'M');
  qr.addData(text);
  qr.make();

  const count = qr.getModuleCount();
  const quietZone = 2;
  const total = count + quietZone * 2;

  let paths = '';
  for (let row = 0; row < count; row++) {
    for (let col = 0; col < count; col++) {
      if (qr.isDark(row, col)) {
        paths += `M${col + quietZone},${row + quietZone}h1v1h-1z`;
      }
    }
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} ${total}" shape-rendering="crispEdges" role="img" aria-label="QR Code"><rect width="${total}" height="${total}" fill="#ffffff"/><path d="${paths}" fill="#0b100e"/></svg>`;
}
