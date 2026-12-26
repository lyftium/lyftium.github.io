(() => {
  const root = document.getElementById('gpu-replay');
  const svg = root.querySelector('svg');
  const picker = root.querySelector('.gpu-controls');
  const select = picker.querySelector('select');
  const metric = picker.querySelectorAll('button');
  const names = ['FP32', 'FP16 allowed'];
  const colors = ['#8fc7ff', '#79e1c4'];
  let field = 'median';

  function render() {
    const data = gpuPasses[select.value][field];
    const top = Math.ceil((Math.max(...data.flat()) + 0.15) * 2) / 2;
    const bottom = Math.max(0, Math.floor((Math.min(...data.flat()) - 0.10) * 2) / 2);
    const y = value => 212 - (value - bottom) * 165 / (top - bottom);
    const x = i => 78 + i * 94;
    const title = field === 'median' ? 'Median' : '95th percentile';
    const ns = svg.namespaceURI;
    svg.replaceChildren();
    function add(tag, attrs, text) {
      const node = document.createElementNS(ns, tag);
      for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
      if (text) node.textContent = text;
      svg.append(node);
    }
    for (let i = 0; i <= 4; i++) {
      const tick = bottom + i * (top - bottom) / 4;
      add('path', {d: 'M60 ' + y(tick) + ' H476', stroke: 'currentColor', opacity: 0.2});
      add('text', {x: 50, y: y(tick) + 6, 'text-anchor': 'end'}, tick.toFixed(2));
    }
    data[0].forEach((_, i) => add('text', {x: x(i), y: 256, 'text-anchor': 'middle'}, String(i + 1)));
    data.forEach((values, j) => {
      const points = values.map((v,i) => x(i) + ',' + y(v)).join(' ');
      add('polyline', {points, stroke: colors[j], fill: 'none', 'stroke-width': 3, 'stroke-dasharray': j ? 'none' : '6 5'});
    });
    data.forEach((values, j) => values.forEach((v,i) => {
      const above = j ? v > data[0][i] : v >= data[1][i];
      add('circle', {cx: x(i), cy: y(v), r: 5, fill: colors[j]});
      add('text', {x: x(i), y: y(v) + (above ? -14 : 25), fill: colors[j], 'text-anchor':'middle'}, v.toFixed(2));
    }));
    svg.setAttribute('aria-label', title + ' per pass in milliseconds. ' + data.map((a,j) => names[j] + ' ' + a.map(v=>v.toFixed(2)).join(', ')).join('. '));
    root.querySelector('figcaption').textContent = title + ' per pass (ms)';
    root.querySelector('.gpu-help').textContent = field === 'median'
      ? 'Half of the 64 calls in each pass finished within the time shown.'
      : 'This shows the slow end of each pass. About 95% of calls finished within the time shown.';
    metric.forEach(b => b.setAttribute('aria-pressed', String(b.value === field)));
  }
  for (const key of Object.keys(gpuPasses)) select.add(new Option(key, key));
  select.hidden = select.options.length === 1;
  select.addEventListener('change', render);
  metric.forEach(b => b.addEventListener('click', () => { field = b.value; render(); }));
  render();
  picker.hidden = false;
})();
