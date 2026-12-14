// ResumeCraft 最小 PDF 写入器：每个页面 = 整页 JPEG 底图 + 透明原生文字层。
// 文字层用渲染模式 3（不描画），仅用于搜索、复制与 ATS 提取，视觉与预览完全一致。
// 字体使用 PDF 标准 CJK 字体 STSong-Light（不嵌入），编码 UniGB-UCS2-H，
// 另挂 ToUnicode CMap（CID 恒等映射），中英文均可被主流阅读器正确提取。
// 页面固定 595.28 × 841.89 pt（A4 铺满），与旧 jsPDF 输出的几何完全一致。
(function (global) {
  'use strict';

  var PAGE_W = 595.28;
  var PAGE_H = 841.89;

  function bytesOfText(text) {
    return new TextEncoder().encode(text);
  }

  function concat(parts) {
    var total = 0;
    for (var i = 0; i < parts.length; i += 1) {
      total += typeof parts[i] === 'string' ? bytesOfText(parts[i]).length : parts[i].length;
    }
    var out = new Uint8Array(total);
    var offset = 0;
    for (var j = 0; j < parts.length; j += 1) {
      // 字符串成员必须先转成字节再 set()：TypedArray.set 会把字符逐位转数字，
      // 非数字字符会静默变成 0，直接毁掉 /Length、/Subtype 等对象头。
      var part = typeof parts[j] === 'string' ? bytesOfText(parts[j]) : parts[j];
      out.set(part, offset);
      offset += part.length;
    }
    return out;
  }

  function jpegFromDataUrl(dataUrl) {
    var comma = dataUrl.indexOf(',');
    var base64 = comma === -1 ? dataUrl : dataUrl.slice(comma + 1);
    var binary = atob(base64);
    var bytes = new Uint8Array(binary.length);
    for (var i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
    return bytes;
  }

  // UCS-2BE 十六进制串（UniGB-UCS2-H 的 2 字节编码）
  function hexOf(text) {
    var out = '';
    for (var i = 0; i < text.length; i += 1) {
      var code = text.charCodeAt(i);
      var hi = ((code >> 8) & 0xFF).toString(16);
      var lo = (code & 0xFF).toString(16);
      out += (hi.length < 2 ? '0' + hi : hi) + (lo.length < 2 ? '0' + lo : lo);
    }
    return out;
  }

  function pt(value) {
    return String(Math.round(value * 100) / 100);
  }

  // pages: [{ image: Uint8Array, width, height, lines: [{ text, x, y, size }] }]
  // 坐标单位 pt；y 为文字基线到页底的距离。返回完整 PDF 的 Uint8Array。
  function build(pages) {
    var objects = [null];
    function push(parts) {
      objects.push(typeof parts === 'string' ? bytesOfText(parts) : concat(parts));
      return objects.length - 1;
    }

    // 对象编号：1 Catalog、2 Pages、3 Type0 字体、4 CIDFont、5 ToUnicode，
    // 之后每页 3 个对象（Page / Contents / Image）。
    push('<< /Type /Catalog /Pages 2 0 R >>');
    var kids = [];
    for (var pageIndex = 0; pageIndex < pages.length; pageIndex += 1) {
      kids.push((6 + pageIndex * 3) + ' 0 R');
    }
    push('<< /Type /Pages /Kids [' + kids.join(' ') + '] /Count ' + pages.length + ' >>');
    push('<< /Type /Font /Subtype /Type0 /BaseFont /STSong-Light /Encoding /UniGB-UCS2-H /DescendantFonts [4 0 R] /ToUnicode 5 0 R >>');
    push('<< /Type /Font /Subtype /CIDFontType0 /BaseFont /STSong-Light /CIDSystemInfo << /Registry (Adobe) /Ordering (GB1) /Supplement 4 >> >>');
    var toUnicode = bytesOfText(
      '/CIDInit /ProcSet findresource begin\n' +
      '12 dict begin\n' +
      'begincmap\n' +
      '/CIDSystemInfo << /Registry (Adobe) /Ordering (UCS) /Supplement 0 >> def\n' +
      '/CMapName /Adobe-Identity-UCS def\n' +
      '/CMapType 2 def\n' +
      '1 begincodespacerange\n' +
      '<0000> <FFFF>\n' +
      'endcodespacerange\n' +
      '1 beginbfrange\n' +
      '<0000> <FFFF> <0000>\n' +
      'endbfrange\n' +
      'endcmap\n' +
      'CMapName currentdict /CMap defineresource pop\n' +
      'end\n' +
      'end\n'
    );
    push(['<< /Length ' + toUnicode.length + ' >>\nstream\n', toUnicode, bytesOfText('\nendstream')]);

    pages.forEach(function (page, index) {
      var pageId = 6 + index * 3;
      var contentsId = pageId + 1;
      var imageId = pageId + 2;
      push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + PAGE_W + ' ' + PAGE_H + '] /Resources << /XObject << /Im0 ' + imageId + ' 0 R >> /Font << /F1 3 0 R >> >> /Contents ' + contentsId + ' 0 R >>');

      var ops = ['q\n' + PAGE_W + ' 0 0 ' + PAGE_H + ' 0 0 cm\n/Im0 Do\nQ\n'];
      var lines = page.lines || [];
      if (lines.length) {
        ops.push('BT\n3 Tr\n');
        for (var lineIndex = 0; lineIndex < lines.length; lineIndex += 1) {
          var line = lines[lineIndex];
          var text = String(line.text || '');
          if (!text) continue;
          var size = Number(line.size) || 10;
          if (size < 1) size = 1;
          if (size > 200) size = 200;
          ops.push('/F1 ' + pt(size) + ' Tf\n' + pt(line.x) + ' ' + pt(line.y) + ' Td\n<' + hexOf(text) + '> Tj\n');
        }
        ops.push('ET\n');
      }
      var stream = bytesOfText(ops.join(''));
      push(['<< /Length ' + stream.length + ' >>\nstream\n', stream, bytesOfText('\nendstream')]);

      var image = page.image instanceof Uint8Array ? page.image : jpegFromDataUrl(String(page.image));
      push(['<< /Type /XObject /Subtype /Image /Width ' + (page.width || 1600) + ' /Height ' + (page.height || 2246) + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + image.length + ' >>\nstream\n', image, bytesOfText('\nendstream')]);
    });

    var header = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2D, 0x31, 0x2E, 0x34, 0x0A, 0x25, 0xE2, 0xE3, 0xCF, 0xD3, 0x0A]);
    var chunks = [header];
    var offsets = new Array(objects.length);
    var running = header.length;
    for (var id = 1; id < objects.length; id += 1) {
      // 每个对象必须有 "N 0 obj" 头与 "endobj" 尾，xref 偏移指向对象头，
      // 否则 PDFium/Acrobat 会判定文件损坏而拒绝打开。
      var head = bytesOfText(id + ' 0 obj\n');
      var tail = bytesOfText('\nendobj\n');
      offsets[id] = running;
      chunks.push(head, objects[id], tail);
      running += head.length + objects[id].length + tail.length;
    }
    var xrefAt = running;
    var xrefParts = ['xref\n0 ' + objects.length + '\n0000000000 65535 f \n'];
    for (var xid = 1; xid < objects.length; xid += 1) {
      var position = String(offsets[xid]);
      while (position.length < 10) position = '0' + position;
      xrefParts.push(position + ' 00000 n \n');
    }
    xrefParts.push('trailer\n<< /Size ' + objects.length + ' /Root 1 0 R >>\nstartxref\n' + xrefAt + '\n%%EOF\n');
    chunks.push(bytesOfText(xrefParts.join('')));
    return concat(chunks);
  }

  global.ResumePdfWriter = {
    build: build,
    jpegFromDataUrl: jpegFromDataUrl
  };
})(window);
