(() => {
  const root = document.querySelector('#inspection');
  const panel = root.querySelector('.experiment');
  const size = panel.querySelector('select');
  const slider = panel.querySelector('input');
  const reset = panel.querySelector('button');
  const output = panel.querySelector('output');
  const meters = panel.querySelectorAll('meter');

  function render() {
    const run = inspectionRuns[size.value];
    const threshold = Number(slider.value);
    const [found, extra] = run.curve[threshold];
    const [positive, negative] = run.curve[0];
    const baseline = threshold === run.cutoff_pct;
    slider.setAttribute('aria-valuetext', (threshold / 100).toFixed(2));
    panel.querySelector('strong').textContent = (threshold / 100).toFixed(2);
    output.textContent = (baseline ? 'Validation cutoff' : 'Exploring test data') +
      ' · ' + (100 * found / positive).toFixed(1) + '% of defects caught';
    [positive - found, extra].forEach((value, i) => {
      const meter = meters[i];
      meter.value = value;
      meter.parentNode.querySelector('b').textContent = value + ' / ' + meter.max;
    });
  }
  function restore() {
    slider.value = inspectionRuns[size.value].cutoff_pct;
    render();
  }
  size.addEventListener('change', restore);
  slider.addEventListener('input', render);
  reset.addEventListener('click', restore);
  restore();
  panel.hidden = false;
})();
