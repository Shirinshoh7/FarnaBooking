(function () {
  var script = document.currentScript || document.querySelector('script[data-clinic]');
  var base = script ? script.src.replace('/embed.js', '') : '';
  var iframe = document.createElement('iframe');
  iframe.src = base + '/booking';
  iframe.style.cssText = 'width:100%;border:none;min-height:600px;border-radius:12px;';
  iframe.setAttribute('allowtransparency', 'true');
  iframe.setAttribute('loading', 'lazy');
  iframe.setAttribute('title', 'Farna Euroclinic — Online booking');

  // Auto-resize via postMessage (the booking page should send its height)
  window.addEventListener('message', function (e) {
    if (e.data && e.data.type === 'farna-height') {
      iframe.style.height = e.data.height + 'px';
    }
  });

  var container = document.getElementById('farna-booking') || document.currentScript?.parentElement;
  if (container) container.appendChild(iframe);
})();
