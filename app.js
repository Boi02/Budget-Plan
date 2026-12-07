(() => {
  const STORAGE_KEY = 'muji_budget_entries_v1';
  const CURRENCY_KEY = 'muji_budget_currency_v1';

  // MUJI-inspired natural stationery & textile palette
  const MUJI_PALETTE = [
    '#7F0019', // Enji Crimson
    '#C4A484', // Unbleached Kraft
    '#5E6A6E', // Slate Stone
    '#7E8F7B', // Matcha Sage
    '#B57C63', // Warm Terracotta
    '#4A5D73', // Aizome Indigo
    '#C9B182', // Raw Linen
    '#8B8178', // Warm Taupe
    '#6B5B53', // Roasted Cedar
    '#9AA7A0', // Pale Eucalyptus
  ];

  const STARTER_ENTRIES = [
    { id: cryptoId(), name: 'Cloud Storage', value: 2.99 },
    { id: cryptoId(), name: 'Music Streaming', value: 10.99 },
    { id: cryptoId(), name: 'Fitness Club', value: 38.0 },
  ];

  // DOM references
  const pieChartEl = document.getElementById('pieChart');
  const chartLegendEl = document.getElementById('chartLegend');
  const chartTooltipEl = document.getElementById('chartTooltip');
  const totalValueEl = document.getElementById('totalValue');
  const annualEstimateEl = document.getElementById('annualEstimate');
  const entryCountBadgeEl = document.getElementById('entryCountBadge');

  const currencySelectEl = document.getElementById('currencySelect');
  const inputCurrencyPrefixEl = document.getElementById('inputCurrencyPrefix');

  const entryFormEl = document.getElementById('entryForm');
  const subNameInput = document.getElementById('subName');
  const subValueInput = document.getElementById('subValue');
  const formErrorEl = document.getElementById('formError');

  const entriesHeadEl = document.getElementById('entriesHead');
  const entriesListEl = document.getElementById('entriesList');
  const emptyStateEl = document.getElementById('emptyState');
  const clearAllBtn = document.getElementById('clearAllBtn');

  let entries = loadEntries();
  let currency = loadCurrency();

  function cryptoId() {
    if (window.crypto && typeof window.crypto.randomUUID === 'function') {
      return window.crypto.randomUUID();
    }
    return 'id_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8);
  }

  function loadEntries() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw === null) {
        return STARTER_ENTRIES;
      }
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed.filter(
        (item) =>
          item &&
          typeof item.name === 'string' &&
          typeof item.value === 'number' &&
          Number.isFinite(item.value) &&
          item.value > 0
      );
    } catch {
      return STARTER_ENTRIES;
    }
  }

  function saveEntries() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
    } catch {
      // Ignore storage quota errors
    }
  }

  function loadCurrency() {
    try {
      return localStorage.getItem(CURRENCY_KEY) || '$';
    } catch {
      return '$';
    }
  }

  function saveCurrency(sym) {
    try {
      localStorage.setItem(CURRENCY_KEY, sym);
    } catch {
      // Ignore storage quota errors
    }
  }

  function formatMoney(amount) {
    const isYen = currency === '¥';
    const formatted = amount.toLocaleString(undefined, {
      minimumFractionDigits: isYen ? 0 : 2,
      maximumFractionDigits: isYen ? 0 : 2,
    });
    return `${currency}${formatted}`;
  }

  function getSliceColor(index) {
    return MUJI_PALETTE[index % MUJI_PALETTE.length];
  }

  function polarToCartesian(cx, cy, r, angleDeg) {
    const rad = ((angleDeg - 90) * Math.PI) / 180;
    return {
      x: cx + r * Math.cos(rad),
      y: cy + r * Math.sin(rad),
    };
  }

  function buildPieSlicePath(cx, cy, r, startAngle, endAngle) {
    const start = polarToCartesian(cx, cy, r, endAngle);
    const end = polarToCartesian(cx, cy, r, startAngle);
    const largeArc = endAngle - startAngle > 180 ? 1 : 0;
    return [
      `M ${cx} ${cy}`,
      `L ${start.x.toFixed(3)} ${start.y.toFixed(3)}`,
      `A ${r} ${r} 0 ${largeArc} 0 ${end.x.toFixed(3)} ${end.y.toFixed(3)}`,
      'Z',
    ].join(' ');
  }

  function setHoverState(activeIndex) {
    const slices = pieChartEl.querySelectorAll('.pie-slice');
    const legendItems = chartLegendEl.querySelectorAll('.legend-item');

    if (activeIndex === null) {
      pieChartEl.classList.remove('has-hover');
      slices.forEach((s) => s.classList.remove('is-active'));
      legendItems.forEach((l) => l.classList.remove('is-active'));
      chartTooltipEl.hidden = true;
      return;
    }

    pieChartEl.classList.add('has-hover');
    slices.forEach((s, i) => s.classList.toggle('is-active', i === activeIndex));
    legendItems.forEach((l, i) => l.classList.toggle('is-active', i === activeIndex));

    const total = entries.reduce((sum, item) => sum + item.value, 0);
    const item = entries[activeIndex];
    if (item && total > 0) {
      const pct = ((item.value / total) * 100).toFixed(1);
      chartTooltipEl.textContent = `${item.name} · ${formatMoney(item.value)} (${pct}%)`;
      chartTooltipEl.hidden = false;
    }
  }

  function renderPieChart(total) {
    const SVG_NS = 'http://www.w3.org/2000/svg';
    pieChartEl.innerHTML = '';
    chartLegendEl.innerHTML = '';
    pieChartEl.classList.remove('has-hover');
    chartTooltipEl.hidden = true;

    const cx = 120;
    const cy = 120;
    const radius = 104;

    if (entries.length === 0 || total <= 0) {
      const emptyCircle = document.createElementNS(SVG_NS, 'circle');
      emptyCircle.setAttribute('cx', String(cx));
      emptyCircle.setAttribute('cy', String(cy));
      emptyCircle.setAttribute('r', String(radius));
      emptyCircle.setAttribute('fill', '#F2EFE9');
      emptyCircle.setAttribute('stroke', '#DED8CD');
      emptyCircle.setAttribute('stroke-width', '1.5');
      emptyCircle.setAttribute('stroke-dasharray', '4 4');
      pieChartEl.appendChild(emptyCircle);

      const label = document.createElementNS(SVG_NS, 'text');
      label.setAttribute('x', String(cx));
      label.setAttribute('y', String(cy + 4));
      label.setAttribute('text-anchor', 'middle');
      label.setAttribute('fill', '#9B958C');
      label.setAttribute('font-size', '12');
      label.setAttribute('letter-spacing', '0.06em');
      label.textContent = 'NO DATA';
      pieChartEl.appendChild(label);
      return;
    }

    let currentAngle = 0;

    entries.forEach((entry, index) => {
      const ratio = entry.value / total;
      const sliceAngle = ratio * 360;
      const color = getSliceColor(index);

      let shape;
      if (entries.length === 1) {
        shape = document.createElementNS(SVG_NS, 'circle');
        shape.setAttribute('cx', String(cx));
        shape.setAttribute('cy', String(cy));
        shape.setAttribute('r', String(radius));
      } else {
        const endAngle = currentAngle + sliceAngle;
        shape = document.createElementNS(SVG_NS, 'path');
        shape.setAttribute('d', buildPieSlicePath(cx, cy, radius, currentAngle, endAngle));
        currentAngle = endAngle;
      }

      shape.setAttribute('fill', color);
      shape.setAttribute('stroke', '#FFFFFF');
      shape.setAttribute('stroke-width', entries.length === 1 ? '0' : '1.75');
      shape.setAttribute('class', 'pie-slice');
      shape.setAttribute('tabindex', '0');
      shape.setAttribute(
        'aria-label',
        `${entry.name}: ${formatMoney(entry.value)} (${(ratio * 100).toFixed(1)}%)`
      );

      shape.addEventListener('mouseenter', () => setHoverState(index));
      shape.addEventListener('mouseleave', () => setHoverState(null));
      shape.addEventListener('focus', () => setHoverState(index));
      shape.addEventListener('blur', () => setHoverState(null));

      pieChartEl.appendChild(shape);

      // Legend item
      const li = document.createElement('li');
      li.className = 'legend-item';
      li.innerHTML = `
        <span class="legend-left">
          <span class="swatch" style="background-color: ${color}"></span>
          <span class="legend-name"></span>
        </span>
        <span class="legend-pct">${(ratio * 100).toFixed(1)}%</span>
      `;
      li.querySelector('.legend-name').textContent = entry.name;
      li.addEventListener('mouseenter', () => setHoverState(index));
      li.addEventListener('mouseleave', () => setHoverState(null));
      chartLegendEl.appendChild(li);
    });
  }

  function renderEntries(total) {
    entriesListEl.innerHTML = '';

    const hasEntries = entries.length > 0;
    entriesHeadEl.hidden = !hasEntries;
    emptyStateEl.hidden = hasEntries;
    clearAllBtn.hidden = !hasEntries;

    entries.forEach((entry, index) => {
      const color = getSliceColor(index);
      const pct = total > 0 ? ((entry.value / total) * 100).toFixed(1) : '0.0';

      const li = document.createElement('li');
      li.className = 'entry-row';

      const nameCell = document.createElement('div');
      nameCell.className = 'entry-name-cell';

      const swatch = document.createElement('span');
      swatch.className = 'swatch';
      swatch.style.backgroundColor = color;

      const nameText = document.createElement('span');
      nameText.className = 'entry-name-text';
      nameText.textContent = entry.name;

      nameCell.appendChild(swatch);
      nameCell.appendChild(nameText);

      const shareCell = document.createElement('span');
      shareCell.className = 'col-right entry-share';
      shareCell.textContent = `${pct}%`;

      const valueCell = document.createElement('span');
      valueCell.className = 'col-right entry-value';
      valueCell.textContent = formatMoney(entry.value);

      const deleteBtn = document.createElement('button');
      deleteBtn.type = 'button';
      deleteBtn.className = 'delete-btn';
      deleteBtn.setAttribute('aria-label', `Remove ${entry.name}`);
      deleteBtn.title = `Remove ${entry.name}`;
      deleteBtn.textContent = '×';
      deleteBtn.addEventListener('click', () => {
        entries = entries.filter((item) => item.id !== entry.id);
        saveEntries();
        render();
      });

      li.appendChild(nameCell);
      li.appendChild(shareCell);
      li.appendChild(valueCell);
      li.appendChild(deleteBtn);

      entriesListEl.appendChild(li);
    });
  }

  function render() {
    const total = entries.reduce((sum, item) => sum + item.value, 0);

    // Sync currency UI
    currencySelectEl.value = currency;
    inputCurrencyPrefixEl.textContent = currency.trim();

    // Update summary totals
    totalValueEl.textContent = formatMoney(total);
    annualEstimateEl.textContent = `Estimated ${formatMoney(total * 12)} / year`;
    entryCountBadgeEl.textContent = `${entries.length} ${entries.length === 1 ? 'item' : 'items'}`;

    renderPieChart(total);
    renderEntries(total);
  }

  function showError(msg) {
    formErrorEl.textContent = msg;
    formErrorEl.hidden = !msg;
  }

  // Event listeners
  entryFormEl.addEventListener('submit', (event) => {
    event.preventDefault();
    const name = subNameInput.value.trim();
    const rawValue = parseFloat(subValueInput.value);

    if (!name) {
      showError('Please enter a subscription name.');
      subNameInput.focus();
      return;
    }

    if (!Number.isFinite(rawValue) || rawValue <= 0) {
      showError('Please enter a valid value greater than 0.');
      subValueInput.focus();
      return;
    }

    showError('');
    entries.push({
      id: cryptoId(),
      name,
      value: Math.round(rawValue * 100) / 100,
    });
    saveEntries();
    render();

    subNameInput.value = '';
    subValueInput.value = '';
    subNameInput.focus();
  });

  subNameInput.addEventListener('input', () => {
    if (!formErrorEl.hidden) showError('');
  });

  subValueInput.addEventListener('input', () => {
    if (!formErrorEl.hidden) showError('');
  });

  currencySelectEl.addEventListener('change', () => {
    currency = currencySelectEl.value;
    saveCurrency(currency);
    render();
  });

  clearAllBtn.addEventListener('click', () => {
    entries = [];
    saveEntries();
    render();
    subNameInput.focus();
  });

  // Initial render
  render();
})();
