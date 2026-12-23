(() => {
  const root = document.querySelector('#frame-budget');
  const fps = root.querySelector('select');
  const output = root.querySelector('output');
  function render() {
    const budget = 1000 / Number(fps.value);
    const totals = nativeTiming.map(series => series.filter(ms => ms <= budget).length);
    output.textContent = budget.toFixed(2) + ' ms available per frame';
    root.querySelectorAll('meter').forEach((meter, i) => {
      meter.value = totals[i];
      meter.nextElementSibling.textContent = totals[i] + ' / ' + nativeTiming[i].length;
    });
  }
  fps.addEventListener('change', render);
  render();
  root.querySelector('.rate').hidden = false;
})();
