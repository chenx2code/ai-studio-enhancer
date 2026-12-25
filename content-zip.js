/**
 * content-zip.js
 * Zero-dependency Store-only ZIP builder and cross-platform filename sanitizer.
 */
(function (global) {
  'use strict';

  global.__AIStudioEnhancer__ = global.__AIStudioEnhancer__ || {};

  const textEncoder = new TextEncoder();

  // Precompute IEEE 802.3 CRC32 lookup table
  const CRC32_TABLE = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    }
    CRC32_TABLE[i] = c >>> 0;
  }

  function crc32(bytes) {
    let crc = 0xffffffff;
    for (let i = 0; i < bytes.length; i++) {
      crc = CRC32_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
    }
    return (crc ^ 0xffffffff) >>> 0;
  }

  function getDosDateTime(date = new Date()) {
    const year = Math.max(1980, date.getFullYear()) - 1980;
    const dosDate = (year << 9) | ((date.getMonth() + 1) << 5) | date.getDate();
    const dosTime = (date.getHours() << 11) | (date.getMinutes() << 5) | (date.getSeconds() >> 1);
    return { dosDate, dosTime };
  }

  // Avoid splitting a UTF-16 surrogate pair when truncating filenames
  function sliceCodeUnitsSafe(str, maxLen) {
    if (maxLen <= 0) return '';
    if (str.length <= maxLen) return str;
    let end = maxLen;
    const code = str.charCodeAt(end - 1);
    if (code >= 0xd800 && code <= 0xdbff) {
      end -= 1;
    }
    return str.slice(0, end);
  }

  function getUtf8ByteLength(str) {
    return textEncoder.encode(str).byteLength;
  }

  // Avoid splitting UTF-16 surrogate pairs while capping UTF-8 byte length (prevents 255-byte FS / .crswap errors on CJK names)
  function sliceUtf8BytesSafe(str, maxBytes) {
    if (maxBytes <= 0 || !str) return '';
    if (getUtf8ByteLength(str) <= maxBytes) return str;
    let out = '';
    let usedBytes = 0;
    for (let i = 0; i < str.length; i++) {
      const code = str.charCodeAt(i);
      let ch = str[i];
      if (code >= 0xd800 && code <= 0xdbff && i + 1 < str.length) {
        const next = str.charCodeAt(i + 1);
        if (next >= 0xdc00 && next <= 0xdfff) {
          ch = str.slice(i, i + 2);
          i++;
        }
      }
      const chBytes = getUtf8ByteLength(ch);
      if (usedBytes + chBytes > maxBytes) break;
      out += ch;
      usedBytes += chBytes;
    }
    return out;
  }

  const WINDOWS_RESERVED = /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(\..*)?$/i;

  function sanitizePathSegment(raw, maxLen = 80, fallback = 'untitled', maxUtf8Bytes = 180) {
    let s = String(raw || '')
      .replace(/[\u0000-\u001f\u007f]/g, '')
      .replace(/[<>:"/\\|?*]/g, '_')
      .replace(/\s+/g, ' ')
      .trim()
      .replace(/[. ]+$/g, '');

    if (!s) s = fallback;
    if (WINDOWS_RESERVED.test(s)) s = '_' + s;

    if (s.length > maxLen) {
      const dotIdx = s.lastIndexOf('.');
      if (dotIdx > 0 && s.length - dotIdx <= 12 && maxLen > s.length - dotIdx) {
        const ext = s.slice(dotIdx);
        const base = sliceCodeUnitsSafe(s, maxLen - ext.length).trim().replace(/[. ]+$/g, '');
        s = (base || fallback) + ext;
      } else {
        s = sliceCodeUnitsSafe(s, maxLen).trim().replace(/[. ]+$/g, '');
      }
    }

    if (maxUtf8Bytes > 0 && getUtf8ByteLength(s) > maxUtf8Bytes) {
      const dotIdx = s.lastIndexOf('.');
      if (dotIdx > 0 && s.length - dotIdx <= 12) {
        const ext = s.slice(dotIdx);
        const extBytes = getUtf8ByteLength(ext);
        if (extBytes < maxUtf8Bytes) {
          const base = sliceUtf8BytesSafe(s.slice(0, dotIdx), maxUtf8Bytes - extBytes).trim().replace(/[. ]+$/g, '');
          s = (base || fallback) + ext;
        } else {
          s = sliceUtf8BytesSafe(s, maxUtf8Bytes).trim().replace(/[. ]+$/g, '');
        }
      } else {
        s = sliceUtf8BytesSafe(s, maxUtf8Bytes).trim().replace(/[. ]+$/g, '');
      }
    }
    return s || fallback;
  }

  function createUniqueNameAllocator() {
    const used = new Set();
    return function allocate(filename) {
      const safe = sanitizePathSegment(filename, 90, 'attachment');
      const dotIdx = safe.lastIndexOf('.');
      const hasExt = dotIdx > 0 && safe.length - dotIdx <= 12;
      const base = hasExt ? safe.slice(0, dotIdx) : safe;
      const ext = hasExt ? safe.slice(dotIdx) : '';

      let candidate = safe;
      let counter = 2;
      while (used.has(candidate.toLowerCase())) {
        candidate = `${base}_${counter}${ext}`;
        counter++;
      }
      used.add(candidate.toLowerCase());
      return candidate;
    };
  }

  function createZipBuilder() {
    const entries = [];

    function addFile(relativePath, data) {
      const normalizedPath = String(relativePath).replace(/^\/+/, '').replace(/\\/g, '/');
      const nameBytes = textEncoder.encode(normalizedPath);
      const contentBytes = typeof data === 'string'
        ? textEncoder.encode(data)
        : (data instanceof Uint8Array ? data : new Uint8Array(data));

      entries.push({
        nameBytes,
        contentBytes,
        crc: crc32(contentBytes),
        size: contentBytes.byteLength
      });
    }

    function buildBlob() {
      const { dosDate, dosTime } = getDosDateTime();
      const chunks = [];
      const centralChunks = [];
      let offset = 0;

      for (let i = 0; i < entries.length; i++) {
        const entry = entries[i];
        const { nameBytes, contentBytes, crc, size } = entry;

        // 1. Local File Header (30 bytes + filename)
        const lfh = new ArrayBuffer(30);
        const lv = new DataView(lfh);
        lv.setUint32(0, 0x04034b50, true); // Local file header signature
        lv.setUint16(4, 20, true);         // Version needed to extract (2.0)
        lv.setUint16(6, 0x0800, true);     // General purpose bit flag: UTF-8 encoding
        lv.setUint16(8, 0, true);          // Compression method: 0 (Store)
        lv.setUint16(10, dosTime, true);
        lv.setUint16(12, dosDate, true);
        lv.setUint32(14, crc, true);
        lv.setUint32(18, size, true);
        lv.setUint32(22, size, true);
        lv.setUint16(26, nameBytes.byteLength, true);
        lv.setUint16(28, 0, true);         // Extra field length

        chunks.push(new Uint8Array(lfh), nameBytes, contentBytes);

        // Release entry buffer reference immediately to reduce peak memory
        entry.contentBytes = null;

        // 2. Central Directory Header (46 bytes + filename)
        const cdh = new ArrayBuffer(46);
        const cv = new DataView(cdh);
        cv.setUint32(0, 0x02014b50, true); // Central file header signature
        cv.setUint16(4, 20, true);         // Version made by
        cv.setUint16(6, 20, true);         // Version needed
        cv.setUint16(8, 0x0800, true);     // UTF-8 flag
        cv.setUint16(10, 0, true);         // Store
        cv.setUint16(12, dosTime, true);
        cv.setUint16(14, dosDate, true);
        cv.setUint32(16, crc, true);
        cv.setUint32(20, size, true);
        cv.setUint32(24, size, true);
        cv.setUint16(28, nameBytes.byteLength, true);
        cv.setUint16(30, 0, true);         // Extra field length
        cv.setUint16(32, 0, true);         // File comment length
        cv.setUint16(34, 0, true);         // Disk number start
        cv.setUint16(36, 0, true);         // Internal file attributes
        cv.setUint32(38, 0, true);         // External file attributes
        cv.setUint32(42, offset, true);    // Relative offset of local header

        centralChunks.push(new Uint8Array(cdh), nameBytes);
        offset += 30 + nameBytes.byteLength + size;
      }

      let centralSize = 0;
      for (let i = 0; i < centralChunks.length; i++) {
        centralSize += centralChunks[i].byteLength;
      }

      // 3. End of Central Directory Record (22 bytes)
      const eocd = new ArrayBuffer(22);
      const ev = new DataView(eocd);
      ev.setUint32(0, 0x06054b50, true);
      ev.setUint16(4, 0, true);
      ev.setUint16(6, 0, true);
      ev.setUint16(8, entries.length, true);
      ev.setUint16(10, entries.length, true);
      ev.setUint32(12, centralSize, true);
      ev.setUint32(16, offset, true);
      ev.setUint16(20, 0, true);

      const blob = new Blob([...chunks, ...centralChunks, new Uint8Array(eocd)], {
        type: 'application/zip'
      });

      // Drop temporary chunk references immediately after constructing Blob
      entries.length = 0;
      chunks.length = 0;
      centralChunks.length = 0;

      return blob;
    }

    return { addFile, buildBlob };
  }

  global.__AIStudioEnhancer__.Zip = {
    createZipBuilder,
    sanitizePathSegment,
    createUniqueNameAllocator
  };
})(window);
