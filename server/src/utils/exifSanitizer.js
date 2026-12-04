/**
 * Pure-Node binary metadata sanitizer for JPEG, PNG, and WebP buffers.
 * Strips EXIF (GPS, camera serial, timestamps), XMP, IPTC, and text chunks
 * without writing any survivor files to local disk.
 */

function stripJpegMetadata(buffer) {
  if (buffer.length < 4 || buffer[0] !== 0xff || buffer[1] !== 0xd8) {
    return buffer;
  }

  const chunks = [buffer.subarray(0, 2)]; // SOI (0xFFD8)
  let offset = 2;

  while (offset + 1 < buffer.length) {
    if (buffer[offset] !== 0xff) {
      chunks.push(buffer.subarray(offset));
      break;
    }

    const marker = buffer[offset + 1];

    // SOS (Start of Scan, 0xFFDA) or EOI (0xFFD9): copy remainder verbatim
    if (marker === 0xda || marker === 0xd9) {
      chunks.push(buffer.subarray(offset));
      break;
    }

    // Standalone markers without length (RST0-RST7, TEM, 0xFF00)
    if (marker === 0x00 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      chunks.push(buffer.subarray(offset, offset + 2));
      offset += 2;
      continue;
    }

    if (offset + 3 >= buffer.length) {
      break;
    }

    const segmentLength = buffer.readUInt16BE(offset + 2);
    const nextOffset = offset + 2 + segmentLength;
    if (nextOffset > buffer.length || segmentLength < 2) {
      chunks.push(buffer.subarray(offset));
      break;
    }

    // Strip APP1..APP15 (0xE1..0xEF — EXIF, XMP, ICC, Adobe) and COM (0xFE)
    const isMetadataSegment = (marker >= 0xe1 && marker <= 0xef) || marker === 0xfe;
    if (!isMetadataSegment) {
      chunks.push(buffer.subarray(offset, nextOffset));
    }

    offset = nextOffset;
  }

  return Buffer.concat(chunks);
}

function stripPngMetadata(buffer) {
  const PNG_SIG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  if (buffer.length < 8 || !buffer.subarray(0, 8).equals(PNG_SIG)) {
    return buffer;
  }

  const STRIP_CHUNKS = new Set(['tEXt', 'iTXt', 'zTXt', 'eXIf', 'tIME']);
  const chunks = [buffer.subarray(0, 8)];
  let offset = 8;

  while (offset + 8 <= buffer.length) {
    const length = buffer.readUInt32BE(offset);
    const type = buffer.subarray(offset + 4, offset + 8).toString('ascii');
    const totalChunkLength = 12 + length;

    if (offset + totalChunkLength > buffer.length) {
      chunks.push(buffer.subarray(offset));
      break;
    }

    if (!STRIP_CHUNKS.has(type)) {
      chunks.push(buffer.subarray(offset, offset + totalChunkLength));
    }

    offset += totalChunkLength;
    if (type === 'IEND') {
      break;
    }
  }

  return Buffer.concat(chunks);
}

function stripWebpMetadata(buffer) {
  if (
    buffer.length < 12 ||
    buffer.subarray(0, 4).toString('ascii') !== 'RIFF' ||
    buffer.subarray(8, 12).toString('ascii') !== 'WEBP'
  ) {
    return buffer;
  }

  const STRIP_CHUNKS = new Set(['EXIF', 'XMP ']);
  const bodyChunks = [];
  let offset = 12;

  while (offset + 8 <= buffer.length) {
    const chunkId = buffer.subarray(offset, offset + 4).toString('ascii');
    const chunkSize = buffer.readUInt32LE(offset + 4);
    const paddedSize = chunkSize + (chunkSize % 2);
    const nextOffset = offset + 8 + paddedSize;

    if (nextOffset > buffer.length) {
      bodyChunks.push(buffer.subarray(offset));
      break;
    }

    if (!STRIP_CHUNKS.has(chunkId)) {
      bodyChunks.push(buffer.subarray(offset, nextOffset));
    }

    offset = nextOffset;
  }

  const body = Buffer.concat(bodyChunks);
  const header = Buffer.alloc(12);
  header.write('RIFF', 0, 4, 'ascii');
  header.writeUInt32LE(4 + body.length, 4);
  header.write('WEBP', 8, 4, 'ascii');

  return Buffer.concat([header, body]);
}

/**
 * Strips EXIF/metadata from JPEG, PNG, and WebP buffers.
 * Non-image buffers (audio, PDF) are returned unchanged.
 */
export function stripImageMetadata(buffer, mimeType) {
  if (!Buffer.isBuffer(buffer)) {
    return buffer;
  }
  if (mimeType === 'image/jpeg') {
    return stripJpegMetadata(buffer);
  }
  if (mimeType === 'image/png') {
    return stripPngMetadata(buffer);
  }
  if (mimeType === 'image/webp') {
    return stripWebpMetadata(buffer);
  }
  return buffer;
}
