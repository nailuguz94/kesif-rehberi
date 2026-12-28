// Lightweight pure-JS EXIF reader to extract GPS coordinates & date from JPEG files

function getUint16(view, offset, littleEndian) {
  return view.getUint16(offset, littleEndian);
}

function getUint32(view, offset, littleEndian) {
  return view.getUint32(offset, littleEndian);
}

function readAscii(view, offset, length) {
  let out = '';
  for (let i = 0; i < length; i += 1) {
    const code = view.getUint8(offset + i);
    if (code === 0) break;
    out += String.fromCharCode(code);
  }
  return out;
}

function readRationals(view, valueOffset, count, littleEndian) {
  const values = [];
  for (let i = 0; i < count; i += 1) {
    const num = getUint32(view, valueOffset + i * 8, littleEndian);
    const den = getUint32(view, valueOffset + i * 8 + 4, littleEndian);
    values.push(den ? num / den : 0);
  }
  return values;
}

function dmsToDecimal(dms, ref) {
  if (!dms || dms.length < 3) return null;
  let dec = dms[0] + dms[1] / 60 + dms[2] / 3600;
  if (ref === 'S' || ref === 'W') dec *= -1;
  return Number.isFinite(dec) ? dec : null;
}

export async function extractExifFromFile(file) {
  const empty = { gps: null, make: '', model: '', dateTime: '' };
  if (!file || typeof file.arrayBuffer !== 'function') return empty;

  try {
    // Only need the first 128 KB where EXIF APP1 lives
    const slice = file.slice(0, 131072);
    const buffer = await slice.arrayBuffer();
    const view = new DataView(buffer);

    if (view.byteLength < 12 || view.getUint16(0, false) !== 0xffd8) {
      return empty;
    }

    let offset = 2;
    while (offset + 4 < view.byteLength) {
      const marker = view.getUint16(offset, false);
      offset += 2;
      if (marker === 0xffe1) {
        const header = readAscii(view, offset + 2, 4);
        if (header !== 'Exif') return empty;

        const tiffStart = offset + 8;
        const endianMark = view.getUint16(tiffStart, false);
        const littleEndian = endianMark === 0x4949;
        const firstIfdOffset = getUint32(view, tiffStart + 4, littleEndian);
        const ifd0Start = tiffStart + firstIfdOffset;

        if (ifd0Start + 2 > view.byteLength) return empty;
        const entryCount = getUint16(view, ifd0Start, littleEndian);

        let gpsIfdOffset = null;
        let make = '';
        let model = '';
        let dateTime = '';

        for (let i = 0; i < entryCount; i += 1) {
          const entry = ifd0Start + 2 + i * 12;
          if (entry + 12 > view.byteLength) break;
          const tag = getUint16(view, entry, littleEndian);
          const count = getUint32(view, entry + 4, littleEndian);
          const valueOrOffset = getUint32(view, entry + 8, littleEndian);

          if (tag === 0x010f && count > 4) {
            make = readAscii(view, tiffStart + valueOrOffset, Math.min(count, 32)).trim();
          } else if (tag === 0x0110 && count > 4) {
            model = readAscii(view, tiffStart + valueOrOffset, Math.min(count, 32)).trim();
          } else if (tag === 0x0132 && count > 4) {
            dateTime = readAscii(view, tiffStart + valueOrOffset, Math.min(count, 32)).trim();
          } else if (tag === 0x8825) {
            gpsIfdOffset = tiffStart + valueOrOffset;
          }
        }

        let gps = null;
        if (gpsIfdOffset && gpsIfdOffset + 2 < view.byteLength) {
          const gpsCount = getUint16(view, gpsIfdOffset, littleEndian);
          let latRef = 'N';
          let lonRef = 'E';
          let latDms = null;
          let lonDms = null;
          let hAccuracy = null; // GPSHPositioningError (metre), varsa

          for (let i = 0; i < gpsCount; i += 1) {
            const entry = gpsIfdOffset + 2 + i * 12;
            if (entry + 12 > view.byteLength) break;
            const tag = getUint16(view, entry, littleEndian);
            const count = getUint32(view, entry + 4, littleEndian);
            const rawVal = getUint32(view, entry + 8, littleEndian);

            if (tag === 1) {
              latRef = String.fromCharCode(view.getUint8(entry + 8));
            } else if (tag === 3) {
              lonRef = String.fromCharCode(view.getUint8(entry + 8));
            } else if (tag === 2 && count === 3) {
              const addr = tiffStart + rawVal;
              if (addr + 24 <= view.byteLength) {
                latDms = readRationals(view, addr, 3, littleEndian);
              }
            } else if (tag === 31 && count === 1) {
              const addr = tiffStart + rawVal;
              if (addr + 8 <= view.byteLength) {
                const [err] = readRationals(view, addr, 1, littleEndian);
                if (Number.isFinite(err) && err > 0) hAccuracy = err;
              }
            } else if (tag === 4 && count === 3) {
              const addr = tiffStart + rawVal;
              if (addr + 24 <= view.byteLength) {
                lonDms = readRationals(view, addr, 3, littleEndian);
              }
            }
          }

          const lat = dmsToDecimal(latDms, latRef);
          const lon = dmsToDecimal(lonDms, lonRef);
          // (0,0) gibi boş/bozuk koordinatları geçersiz say
          const looksValid =
            lat !== null && lon !== null && Math.abs(lat) <= 90 && Math.abs(lon) <= 180 &&
            !(Math.abs(lat) < 1e-6 && Math.abs(lon) < 1e-6);
          if (looksValid) {
            gps = { lat, lon, accuracy: hAccuracy };
          }
        }

        return { gps, make, model, dateTime };
      }

      if ((marker & 0xff00) !== 0xff00) break;
      const segLen = view.getUint16(offset, false);
      offset += segLen;
    }
  } catch {
    return empty;
  }

  return empty;
}
