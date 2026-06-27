/* ============================================================
   QR Generator logic — qr-code-styling + custom frame export
   ============================================================ */
(function () {
  'use strict';

  // ---------- theme toggle (shared with portfolio) ----------
  (function () {
    var root = document.documentElement, KEY = 'vt-theme';
    var labels = document.querySelectorAll('[data-theme-toggle] .tlabel');
    function sync(t) {
      root.setAttribute('data-theme', t);
      labels.forEach(function (el) { el.textContent = t === 'dark' ? 'Light' : 'Dark'; });
    }
    var cur = root.getAttribute('data-theme') || localStorage.getItem(KEY) || 'light';
    sync(cur);
    document.querySelectorAll('[data-theme-toggle]').forEach(function (b) {
      b.addEventListener('click', function () {
        cur = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
        try { localStorage.setItem(KEY, cur); } catch (e) {}
        sync(cur);
      });
    });
  })();

  // ---------- state ----------
  var state = {
    data: 'https://chrome.net.ua',
    dotType: 'square',
    cornerType: 'square',
    centerType: 'square',
    fg: '#17150f',
    bg: '#ece8df',
    transparent: false,
    logo: null,         // dataURL
    logoSize: 0.4,
    frame: 'none',
    frameLabel: 'SCAN ME',
    frameColor: '#c1440e',
    size: 512
  };

  var $ = function (id) { return document.getElementById(id); };
  var holder = $('qr');
  var frameBox = $('frameBox');
  var labelView = $('frameLabelView');

  // ---------- build qr-code-styling instance ----------
  var qr = new QRCodeStyling(buildOptions());
  qr.append(holder);

  function cornerSquareType(t) { return t === 'dot' ? 'dot' : (t === 'extra-rounded' ? 'extra-rounded' : 'square'); }
  function cornerDotType(t) { return t === 'dot' ? 'dot' : 'square'; }

  function buildOptions() {
    var hasLogo = !!state.logo;
    return {
      width: state.size,
      height: state.size,
      type: 'canvas',
      data: state.data || ' ',
      margin: 10,
      qrOptions: { errorCorrectionLevel: hasLogo ? 'H' : 'M' },
      image: state.logo || undefined,
      dotsOptions: { color: state.fg, type: state.dotType },
      cornersSquareOptions: { color: state.fg, type: cornerSquareType(state.cornerType) },
      cornersDotOptions: { color: state.fg, type: cornerDotType(state.centerType) },
      backgroundOptions: { color: state.transparent ? 'rgba(0,0,0,0)' : state.bg },
      imageOptions: { crossOrigin: 'anonymous', margin: 6, imageSize: state.logoSize, hideBackgroundDots: true }
    };
  }

  var renderT;
  function render() {
    clearTimeout(renderT);
    renderT = setTimeout(function () {
      if (!state.data) { holder.style.opacity = '.25'; $('hint').textContent = 'Enter text to generate a code'; }
      else { holder.style.opacity = '1'; $('hint').textContent = 'Live preview · updates as you type'; }
      qr.update(buildOptions());
      applyFramePreview();
    }, 90);
  }

  // ---------- frame preview ----------
  function applyFramePreview() {
    var t = state.frame, c = state.frameColor, lbl = (state.frameLabel || '').trim();
    frameBox.className = 'frame-box' + (t !== 'none' ? ' fr-' + t : '');
    frameBox.style.borderColor = '';
    labelView.style.color = ''; labelView.style.background = '';
    if (t === 'none') { labelView.hidden = true; return; }
    labelView.hidden = !lbl; labelView.textContent = lbl;
    if (t === 'border' || t === 'ribbon') frameBox.style.borderColor = c;
    if (t === 'ribbon') { labelView.style.background = c; labelView.style.color = '#fff'; }
    else { labelView.style.color = c; }
  }

  // ============================================================
  //  EXPORT — composite the frame around the QR onto a canvas
  // ============================================================
  function roundRectPath(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function blobToImage(blob) {
    return new Promise(function (res, rej) {
      var url = URL.createObjectURL(blob), img = new Image();
      img.onload = function () { URL.revokeObjectURL(url); res(img); };
      img.onerror = rej; img.src = url;
    });
  }

  // returns a canvas of the bare QR at export resolution
  function getQRCanvas() {
    return qr.getRawData('png').then(blobToImage).then(function (img) {
      var c = document.createElement('canvas');
      c.width = img.naturalWidth || state.size; c.height = img.naturalHeight || state.size;
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      return c;
    });
  }

  function composite() {
    return getQRCanvas().then(function (qrc) {
      var t = state.frame, qs = qrc.width;
      if (t === 'none') return qrc;

      var label = (state.frameLabel || '').trim();
      var pad = Math.round(qs * 0.06);
      var bw = (t === 'border' || t === 'ribbon') ? Math.round(qs * 0.035) : 0;
      var rad = Math.round(qs * 0.06);
      var labelH = label ? Math.round(qs * (t === 'ribbon' ? 0.15 : 0.16)) : 0;
      var cardBg = state.transparent && t === 'none' ? null : (state.transparent ? state.bg : state.bg);
      // card background: use a readable surface so the (possibly transparent) QR stays scannable
      cardBg = state.bg && state.bg !== 'rgba(0,0,0,0)' ? state.bg : '#ffffff';
      if (state.transparent) cardBg = lightOrPaper();

      var innerW = qs + 2 * pad;
      var cardW = innerW;
      var cardH = pad + qs + (label ? labelH : pad);
      var W = cardW + bw;
      var H = cardH + bw;

      var c = document.createElement('canvas');
      c.width = W; c.height = H;
      var ctx = c.getContext('2d');

      // card surface
      roundRectPath(ctx, bw / 2, bw / 2, cardW, cardH, rad);
      ctx.fillStyle = cardBg; ctx.fill();

      // QR
      ctx.drawImage(qrc, bw / 2 + pad, bw / 2 + pad, qs, qs);

      // ribbon band (clip to card so it follows the rounded corners)
      if (t === 'ribbon' && label) {
        ctx.save();
        roundRectPath(ctx, bw / 2, bw / 2, cardW, cardH, rad); ctx.clip();
        ctx.fillStyle = state.frameColor;
        ctx.fillRect(bw / 2, bw / 2 + cardH - labelH, cardW, labelH);
        ctx.restore();
      }

      // label text
      if (label) {
        var fontPx = Math.round(qs * 0.058);
        ctx.font = '600 ' + fontPx + 'px "IBM Plex Mono", monospace';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillStyle = (t === 'ribbon') ? '#ffffff' : state.frameColor;
        var spaced = label.toUpperCase().split('').join(' ');
        var ly = (t === 'ribbon')
          ? (bw / 2 + cardH - labelH / 2)
          : (bw / 2 + pad + qs + labelH / 2);
        ctx.fillText(spaced, W / 2, ly);
      }

      // border stroke
      if (bw > 0) {
        roundRectPath(ctx, bw / 2, bw / 2, cardW, cardH, rad);
        ctx.lineWidth = bw; ctx.strokeStyle = state.frameColor; ctx.stroke();
      }
      return c;
    });
  }

  function lightOrPaper() {
    return document.documentElement.getAttribute('data-theme') === 'dark' ? '#ffffff' : '#ece8df';
  }

  function fileBase() {
    var s = (state.data || 'qr').replace(/^https?:\/\//, '').replace(/[^a-z0-9]+/gi, '-').replace(/^-+|-+$/g, '').toLowerCase();
    return (s || 'qr').slice(0, 32);
  }

  function downloadPNG() {
    composite().then(function (c) {
      c.toBlob(function (blob) { triggerDownload(blob, fileBase() + '.png'); }, 'image/png');
    });
  }

  function downloadSVG() {
    // bare vector QR (frames are raster only)
    var opts = buildOptions(); opts.type = 'svg';
    var svgQR = new QRCodeStyling(opts);
    svgQR.getRawData('svg').then(function (blob) { triggerDownload(blob, fileBase() + '.svg'); });
  }

  function triggerDownload(blob, name) {
    var url = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = url; a.download = name; document.body.appendChild(a); a.click();
    a.remove(); setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
  }

  // ============================================================
  //  WIRE UP CONTROLS
  // ============================================================
  function segGroup(id, key, after) {
    var g = $(id);
    g.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      g.querySelectorAll('button').forEach(function (x) { x.classList.remove('active'); });
      b.classList.add('active');
      state[key] = b.dataset.val;
      if (after) after();
      render();
    });
  }

  // content
  var dataEl = $('data');
  function updLen() { $('len').textContent = dataEl.value.length; }
  dataEl.addEventListener('input', function () { state.data = dataEl.value; updLen(); render(); });
  state.data = dataEl.value; updLen();

  segGroup('dotType', 'dotType');
  segGroup('cornerType', 'cornerType');
  segGroup('centerType', 'centerType');
  segGroup('frameType', 'frame', function () {
    $('frameExtra').hidden = (state.frame === 'none');
  });

  // colors
  $('fg').addEventListener('input', function () { state.fg = this.value; render(); });
  $('bg').addEventListener('input', function () { state.bg = this.value; if (!state.transparent) render(); });
  $('transparent').addEventListener('change', function () {
    state.transparent = this.checked; $('bg').disabled = this.checked; render();
  });

  // logo
  $('logoBtn').addEventListener('click', function () { $('logo').click(); });
  $('logo').addEventListener('change', function () {
    var f = this.files && this.files[0]; if (!f) return;
    var r = new FileReader();
    r.onload = function () {
      state.logo = r.result;
      $('logoName').textContent = f.name;
      $('logoClear').hidden = false;
      $('logoSizeWrap').hidden = false;
      render();
    };
    r.readAsDataURL(f);
  });
  $('logoClear').addEventListener('click', function () {
    state.logo = null; $('logo').value = ''; $('logoName').textContent = '';
    this.hidden = true; $('logoSizeWrap').hidden = true; render();
  });
  $('logoSize').addEventListener('input', function () { state.logoSize = parseFloat(this.value); render(); });

  // frame label + color
  $('frameLabel').addEventListener('input', function () { state.frameLabel = this.value; render(); });
  $('frameColor').addEventListener('input', function () { state.frameColor = this.value; render(); });

  // size
  $('size').addEventListener('input', function () {
    state.size = parseInt(this.value, 10);
    $('sizeVal').innerHTML = state.size + '&nbsp;px';
    render();
  });

  // downloads
  $('dlPng').addEventListener('click', downloadPNG);
  $('dlSvg').addEventListener('click', downloadSVG);

  // initial paint
  applyFramePreview();
  render();
})();
