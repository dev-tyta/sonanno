/* QR codes for the "full year in review" link. The encoder is the MIT-licensed qrcode-generator (app/js/vendor/qrcode.js).
   Only the module grid is made here, as strings of 0 and 1, so the exported page needs no library: looks.js, video.js and
   exportpage.js draw the grid themselves. */
(function (root) {
  var S = (root.Sonanno = root.Sonanno || {});
  var gen = root.qrcode || (typeof require === 'function' ? require('./vendor/qrcode.js') : null);
  var MAX = 220; // longer addresses make a dense code that phones struggle with: show the button, not a code

  /* {n, rows} for an address, or null when it is empty, too long or cannot be encoded */
  function encode(text) {
    text = String(text || '');
    if (!gen || !text || text.length > MAX) return null;
    try {
      var q = gen(0, 'M'); // auto size, medium error correction
      q.addData(text, 'Byte');
      q.make();
      var n = q.getModuleCount(), rows = [];
      for (var r = 0; r < n; r++) {
        var line = '';
        for (var c = 0; c < n; c++) line += q.isDark(r, c) ? '1' : '0';
        rows.push(line);
      }
      return { n: n, rows: rows };
    } catch (e) { return null; }
  }
  S.qr = { encode: encode, MAX: MAX };
})(typeof globalThis !== 'undefined' ? globalThis : this);
