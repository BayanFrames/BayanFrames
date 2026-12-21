/**
 * Lightweight, zero-copy fragmented MP4 (fMP4) duration & index fixer.
 *
 * Chrome's MediaRecorder outputs fragmented MP4 (`ftyp` + `moov` + `moof`/`mdat`...)
 * with `mvhd.duration = 0`, `tkhd.duration` set only to the FIRST fragment (~3s),
 * `mdhd.duration` written in wrong units (ms instead of timescale ticks), no `mehd`
 * box inside `mvex`, and no `mfra` random-access index at the end of the file.
 *
 * Built-in players like Samsung Gallery / Android MediaMetadataRetriever read
 * `tkhd.duration` and truncate playback to ~3 seconds even though all video and
 * audio fragments are inside the file.
 *
 * This helper scans only the tiny box headers via `Blob.slice()` (never loading
 * the video `mdat` payloads into RAM), patches `mvhd`, `tkhd`, `mdhd`, adds `mehd`
 * inside `mvex`, appends a valid `mfra` random-access index, and reassembles the
 * output as a zero-copy `Blob`.
 */

interface Mp4Box {
  type: string;
  offset: number;
  headerSize: number;
  size: number;
}

interface TrackMeta {
  trackId: number;
  timescale: number;
  tkhdOffsetInMoov: number;
  tkhdHeaderSize: number;
  mdhdOffsetInMoov: number;
  mdhdHeaderSize: number;
  endTicks: number;
}

interface TfraEntry {
  time: number;
  origMoofOffset: number;
  trafNumber: number;
}

function readFourCC(view: DataView, pos: number): string {
  return String.fromCharCode(
    view.getUint8(pos),
    view.getUint8(pos + 1),
    view.getUint8(pos + 2),
    view.getUint8(pos + 3)
  );
}

function readUint64AsNumber(view: DataView, pos: number): number {
  const hi = view.getUint32(pos, false);
  const lo = view.getUint32(pos + 4, false);
  return hi * 0x100000000 + lo;
}

function writeUint64FromNumber(view: DataView, pos: number, value: number): void {
  const clamped = Math.max(0, Math.round(value));
  const hi = Math.floor(clamped / 0x100000000);
  const lo = clamped >>> 0;
  view.setUint32(pos, hi, false);
  view.setUint32(pos + 4, lo, false);
}

function listBoxesInBuffer(buf: Uint8Array, start: number, end: number): Mp4Box[] {
  const view = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  const boxes: Mp4Box[] = [];
  let pos = start;
  while (pos + 8 <= end) {
    let size = view.getUint32(pos, false);
    const type = readFourCC(view, pos + 4);
    let headerSize = 8;
    if (size === 1) {
      if (pos + 16 > end) break;
      size = readUint64AsNumber(view, pos + 8);
      headerSize = 16;
    } else if (size === 0) {
      size = end - pos;
    }
    if (size < headerSize || pos + size > end) break;
    boxes.push({ type, offset: pos, headerSize, size });
    pos += size;
  }
  return boxes;
}

async function readBoxHeaderAt(blob: Blob, offset: number): Promise<Mp4Box | null> {
  if (offset + 8 > blob.size) return null;
  const probeLen = Math.min(16, blob.size - offset);
  const ab = await blob.slice(offset, offset + probeLen).arrayBuffer();
  const view = new DataView(ab);
  let size = view.getUint32(0, false);
  const type = readFourCC(view, 4);
  let headerSize = 8;
  if (size === 1) {
    if (ab.byteLength < 16) return null;
    size = readUint64AsNumber(view, 8);
    headerSize = 16;
  } else if (size === 0) {
    size = blob.size - offset;
  }
  if (size < headerSize || offset + size > blob.size) return null;
  return { type, offset, headerSize, size };
}

function hasNonEmptySampleOffsets(buf: Uint8Array, moovLen: number): boolean {
  const moovBoxes = listBoxesInBuffer(buf, 8, moovLen);
  for (const box of moovBoxes) {
    if (box.type !== 'trak') continue;
    for (const c of listBoxesInBuffer(buf, box.offset + box.headerSize, box.offset + box.size)) {
      if (c.type !== 'mdia') continue;
      for (const m of listBoxesInBuffer(buf, c.offset + c.headerSize, c.offset + c.size)) {
        if (m.type !== 'minf') continue;
        for (const n of listBoxesInBuffer(buf, m.offset + m.headerSize, m.offset + m.size)) {
          if (n.type !== 'stbl') continue;
          const view = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
          for (const s of listBoxesInBuffer(buf, n.offset + n.headerSize, n.offset + n.size)) {
            if (s.type === 'stco' || s.type === 'co64') {
              const count = view.getUint32(s.offset + s.headerSize + 4, false);
              if (count > 0) return true;
            }
          }
        }
      }
    }
  }
  return false;
}

function buildMfraBox(
  trackOrder: number[],
  tfraByTrack: Map<number, TfraEntry[]>,
  moovSizeDelta: number
): Uint8Array {
  const tfraChunks: Uint8Array[] = [];
  for (const trackId of trackOrder) {
    const entries = tfraByTrack.get(trackId);
    if (!entries || entries.length === 0) continue;
    // tfra v1 full box: 8(hdr) + 4(ver/flags) + 4(track_ID) + 4(lengths=0) + 4(entry_count) + entries*(8+8+1+1+1)
    const boxSize = 24 + entries.length * 19;
    const arr = new Uint8Array(boxSize);
    const v = new DataView(arr.buffer);
    v.setUint32(0, boxSize, false);
    arr[4] = 0x74; arr[5] = 0x66; arr[6] = 0x72; arr[7] = 0x61; // 'tfra'
    v.setUint32(8, 0x01000000, false); // version 1, flags 0
    v.setUint32(12, trackId, false);
    v.setUint32(16, 0, false); // 1-byte traf/trun/sample numbers
    v.setUint32(20, entries.length, false);
    let p = 24;
    for (const e of entries) {
      writeUint64FromNumber(v, p, e.time);
      writeUint64FromNumber(v, p + 8, e.origMoofOffset + moovSizeDelta);
      arr[p + 16] = e.trafNumber & 0xff;
      arr[p + 17] = 1;
      arr[p + 18] = 1;
      p += 19;
    }
    tfraChunks.push(arr);
  }

  const mfroSize = 16;
  const totalMfraSize =
    8 + tfraChunks.reduce((acc, c) => acc + c.byteLength, 0) + mfroSize;
  const out = new Uint8Array(totalMfraSize);
  const v = new DataView(out.buffer);
  v.setUint32(0, totalMfraSize, false);
  out[4] = 0x6d; out[5] = 0x66; out[6] = 0x72; out[7] = 0x61; // 'mfra'
  let pos = 8;
  for (const chunk of tfraChunks) {
    out.set(chunk, pos);
    pos += chunk.byteLength;
  }
  v.setUint32(pos, mfroSize, false);
  out[pos + 4] = 0x6d; out[pos + 5] = 0x66; out[pos + 6] = 0x72; out[pos + 7] = 0x6f; // 'mfro'
  v.setUint32(pos + 8, 0, false);
  v.setUint32(pos + 12, totalMfraSize, false);
  return out;
}

export async function fixFragmentedMp4Metadata(
  blob: Blob,
  fallbackDurationSec?: number
): Promise<Blob> {
  try {
    if (blob.size < 64) return blob;

    // Locate top-level `moov` header (usually right after `ftyp`)
    let pos = 0;
    let moovBox: Mp4Box | null = null;
    while (pos < Math.min(blob.size, 64 * 1024)) {
      const box = await readBoxHeaderAt(blob, pos);
      if (!box) break;
      if (box.type === 'moov') {
        moovBox = box;
        break;
      }
      if (box.type === 'moof' || box.type === 'mdat') break;
      pos += box.size;
    }

    if (!moovBox || moovBox.size > 4 * 1024 * 1024 || moovBox.headerSize !== 8) {
      return blob;
    }

    const moovOrig = new Uint8Array(
      await blob.slice(moovBox.offset, moovBox.offset + moovBox.size).arrayBuffer()
    );
    const moovView = new DataView(moovOrig.buffer, moovOrig.byteOffset, moovOrig.byteLength);
    const moovChildren = listBoxesInBuffer(moovOrig, moovBox.headerSize, moovOrig.byteLength);

    const mvhdBox = moovChildren.find((b) => b.type === 'mvhd');
    const mvexBox = moovChildren.find((b) => b.type === 'mvex');
    if (!mvhdBox || !mvexBox) {
      // Not a fragmented MP4 (standard MP4 already writes full moov duration)
      return blob;
    }

    // Refuse to resize `moov` if absolute chunk offsets exist in `stco`/`co64`
    if (hasNonEmptySampleOffsets(moovOrig, moovOrig.byteLength)) {
      return blob;
    }

    const mvhdVersion = moovOrig[mvhdBox.offset + mvhdBox.headerSize];
    const mvhdTimescale = moovView.getUint32(
      mvhdBox.offset + mvhdBox.headerSize + (mvhdVersion === 1 ? 20 : 12),
      false
    );
    if (!mvhdTimescale) return blob;

    // Parse tracks & trex default sample durations
    const tracks = new Map<number, TrackMeta>();
    const trackOrder: number[] = [];
    const trexDefaultDuration = new Map<number, number>();
    let mvexHasMehd = false;

    for (const c of listBoxesInBuffer(
      moovOrig,
      mvexBox.offset + mvexBox.headerSize,
      mvexBox.offset + mvexBox.size
    )) {
      if (c.type === 'mehd') {
        mvexHasMehd = true;
      } else if (c.type === 'trex' && c.size >= 32) {
        const tid = moovView.getUint32(c.offset + c.headerSize + 4, false);
        const defDur = moovView.getUint32(c.offset + c.headerSize + 12, false);
        trexDefaultDuration.set(tid, defDur);
      }
    }

    for (const child of moovChildren) {
      if (child.type !== 'trak') continue;
      let trackId = 0;
      let timescale = 0;
      let tkhdOffsetInMoov = -1;
      let tkhdHeaderSize = 8;
      let mdhdOffsetInMoov = -1;
      let mdhdHeaderSize = 8;

      for (const tc of listBoxesInBuffer(
        moovOrig,
        child.offset + child.headerSize,
        child.offset + child.size
      )) {
        if (tc.type === 'tkhd') {
          tkhdOffsetInMoov = tc.offset;
          tkhdHeaderSize = tc.headerSize;
          const ver = moovOrig[tc.offset + tc.headerSize];
          trackId = moovView.getUint32(
            tc.offset + tc.headerSize + (ver === 1 ? 20 : 12),
            false
          );
        } else if (tc.type === 'mdia') {
          for (const mc of listBoxesInBuffer(
            moovOrig,
            tc.offset + tc.headerSize,
            tc.offset + tc.size
          )) {
            if (mc.type === 'mdhd') {
              mdhdOffsetInMoov = mc.offset;
              mdhdHeaderSize = mc.headerSize;
              const ver = moovOrig[mc.offset + mc.headerSize];
              timescale = moovView.getUint32(
                mc.offset + mc.headerSize + (ver === 1 ? 20 : 12),
                false
              );
            }
          }
        }
      }

      if (trackId && timescale && tkhdOffsetInMoov >= 0 && mdhdOffsetInMoov >= 0) {
        tracks.set(trackId, {
          trackId,
          timescale,
          tkhdOffsetInMoov,
          tkhdHeaderSize,
          mdhdOffsetInMoov,
          mdhdHeaderSize,
          endTicks: 0,
        });
        trackOrder.push(trackId);
      }
    }

    if (tracks.size === 0) return blob;

    // Walk top-level fragments using tiny header slices (skips `mdat` bytes completely!)
    const tfraByTrack = new Map<number, TfraEntry[]>();
    let scanPos = moovBox.offset + moovBox.size;
    let moofCount = 0;
    let hasMfraAlready = false;
    let allMoofsRelative = true;

    while (scanPos + 8 <= blob.size) {
      const box = await readBoxHeaderAt(blob, scanPos);
      if (!box) break;
      if (box.type === 'mfra') {
        hasMfraAlready = true;
      } else if (box.type === 'moof' && box.size <= 4 * 1024 * 1024) {
        moofCount++;
        const moofBuf = new Uint8Array(
          await blob.slice(box.offset, box.offset + box.size).arrayBuffer()
        );
        const moofView = new DataView(moofBuf.buffer, moofBuf.byteOffset, moofBuf.byteLength);
        let trafNumber = 0;

        for (const mc of listBoxesInBuffer(moofBuf, box.headerSize, moofBuf.byteLength)) {
          if (mc.type !== 'traf') continue;
          trafNumber++;
          let tid = 0;
          let tfhdFlags = 0;
          let defaultSampleDuration = 0;
          let tfdt = 0;
          let trunDurationSum = 0;

          for (const tc of listBoxesInBuffer(moofBuf, mc.offset + mc.headerSize, mc.offset + mc.size)) {
            if (tc.type === 'tfhd') {
              const p = tc.offset + tc.headerSize;
              tfhdFlags = moofView.getUint32(p, false) & 0xffffff;
              tid = moofView.getUint32(p + 4, false);
              if (tfhdFlags & 0x000001) {
                // Explicit base-data-offset present -> do NOT shift `moov` size
                allMoofsRelative = false;
              }
              if (!(tfhdFlags & 0x020000)) {
                allMoofsRelative = false;
              }
              let opt = p + 8;
              if (tfhdFlags & 0x000001) opt += 8;
              if (tfhdFlags & 0x000002) opt += 4;
              if (tfhdFlags & 0x000008) {
                defaultSampleDuration = moofView.getUint32(opt, false);
              } else {
                defaultSampleDuration = trexDefaultDuration.get(tid) || 0;
              }
            } else if (tc.type === 'tfdt') {
              const p = tc.offset + tc.headerSize;
              const ver = moofBuf[p];
              tfdt = ver === 1 ? readUint64AsNumber(moofView, p + 4) : moofView.getUint32(p + 4, false);
            } else if (tc.type === 'trun') {
              const p = tc.offset + tc.headerSize;
              const trunFlags = moofView.getUint32(p, false) & 0xffffff;
              const sampleCount = moofView.getUint32(p + 4, false);
              let sp = p + 8;
              if (trunFlags & 0x000001) sp += 4;
              if (trunFlags & 0x000004) sp += 4;
              const hasDur = (trunFlags & 0x000100) !== 0;
              const stride =
                (hasDur ? 4 : 0) +
                (trunFlags & 0x000200 ? 4 : 0) +
                (trunFlags & 0x000400 ? 4 : 0) +
                (trunFlags & 0x000800 ? 4 : 0);
              if (hasDur) {
                for (let s = 0; s < sampleCount && sp + 4 <= tc.offset + tc.size; s++) {
                  trunDurationSum += moofView.getUint32(sp, false);
                  sp += stride;
                }
              } else {
                trunDurationSum += sampleCount * defaultSampleDuration;
              }
            }
          }

          const track = tracks.get(tid);
          if (track) {
            const end = tfdt + trunDurationSum;
            if (end > track.endTicks) {
              track.endTicks = end;
            }
            let list = tfraByTrack.get(tid);
            if (!list) {
              list = [];
              tfraByTrack.set(tid, list);
            }
            list.push({
              time: tfdt,
              origMoofOffset: box.offset,
              trafNumber,
            });
          }
        }
      }
      scanPos += box.size;
    }

    if (moofCount === 0) return blob;

    let maxDurationSec = 0;
    for (const track of tracks.values()) {
      const sec = track.endTicks / track.timescale;
      if (sec > maxDurationSec) maxDurationSec = sec;
    }
    if (maxDurationSec <= 0 && fallbackDurationSec && fallbackDurationSec > 0) {
      maxDurationSec = fallbackDurationSec;
    }
    if (maxDurationSec <= 0) return blob;

    // 1. Patch `mvhd.duration`, `tkhd.duration`, and `mdhd.duration` in-place
    const totalMvhdTicks = Math.round(maxDurationSec * mvhdTimescale);
    if (mvhdVersion === 1) {
      writeUint64FromNumber(moovView, mvhdBox.offset + mvhdBox.headerSize + 24, totalMvhdTicks);
    } else {
      moovView.setUint32(
        mvhdBox.offset + mvhdBox.headerSize + 16,
        Math.min(0xffffffff, totalMvhdTicks),
        false
      );
    }

    for (const track of tracks.values()) {
      const trackSec = track.endTicks > 0 ? track.endTicks / track.timescale : maxDurationSec;
      const tkhdTicks = Math.round(trackSec * mvhdTimescale);
      const tkhdVer = moovOrig[track.tkhdOffsetInMoov + track.tkhdHeaderSize];
      if (tkhdVer === 1) {
        writeUint64FromNumber(moovView, track.tkhdOffsetInMoov + track.tkhdHeaderSize + 28, tkhdTicks);
      } else {
        moovView.setUint32(
          track.tkhdOffsetInMoov + track.tkhdHeaderSize + 20,
          Math.min(0xffffffff, tkhdTicks),
          false
        );
      }

      const mdhdTicks = track.endTicks > 0 ? track.endTicks : Math.round(maxDurationSec * track.timescale);
      const mdhdVer = moovOrig[track.mdhdOffsetInMoov + track.mdhdHeaderSize];
      if (mdhdVer === 1) {
        writeUint64FromNumber(moovView, track.mdhdOffsetInMoov + track.mdhdHeaderSize + 24, mdhdTicks);
      } else {
        moovView.setUint32(
          track.mdhdOffsetInMoov + track.mdhdHeaderSize + 16,
          Math.min(0xffffffff, mdhdTicks),
          false
        );
      }
    }

    // 2. Insert `mehd` v1 (20 bytes) inside `mvex` when safe (all moofs use default-base-is-moof)
    let finalMoov = moovOrig;
    let moovSizeDelta = 0;
    if (!mvexHasMehd && allMoofsRelative && mvexBox.headerSize === 8) {
      const mehd = new Uint8Array(20);
      const mehdView = new DataView(mehd.buffer);
      mehdView.setUint32(0, 20, false);
      mehd[4] = 0x6d; mehd[5] = 0x65; mehd[6] = 0x68; mehd[7] = 0x64; // 'mehd'
      mehdView.setUint32(8, 0x01000000, false); // version 1, flags 0
      writeUint64FromNumber(mehdView, 12, totalMvhdTicks);

      const insertPos = mvexBox.offset + mvexBox.headerSize;
      // Update enclosing `mvex` and `moov` sizes before splicing
      moovView.setUint32(mvexBox.offset, mvexBox.size + mehd.byteLength, false);
      moovView.setUint32(0, moovOrig.byteLength + mehd.byteLength, false);

      finalMoov = new Uint8Array(moovOrig.byteLength + mehd.byteLength);
      finalMoov.set(moovOrig.subarray(0, insertPos), 0);
      finalMoov.set(mehd, insertPos);
      finalMoov.set(moovOrig.subarray(insertPos), insertPos + mehd.byteLength);
      moovSizeDelta = mehd.byteLength;
    }

    const parts: BlobPart[] = [];
    if (moovBox.offset > 0) {
      parts.push(blob.slice(0, moovBox.offset));
    }
    parts.push(finalMoov);
    parts.push(blob.slice(moovBox.offset + moovBox.size));

    // 3. Append `mfra` random-access index for instant seeking on Android/Samsung Gallery
    if (!hasMfraAlready && allMoofsRelative && tfraByTrack.size > 0) {
      parts.push(buildMfraBox(trackOrder, tfraByTrack, moovSizeDelta));
    }

    return new Blob(parts, { type: blob.type || 'video/mp4' });
  } catch {
    return blob;
  }
}
