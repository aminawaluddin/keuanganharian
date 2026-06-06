function parseHash() {
  const hash = window.location.hash.slice(1);
  const [page, params] = hash.split('?');
  const query = new URLSearchParams(params || '');
  return { page: page || 'dashboard', query };
}

async function loadPage(pageName, pageUrl) {
  const appContent = document.getElementById('app-content');
  if (!appContent) return;
  try {
    const response = await fetch(pageUrl);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    appContent.innerHTML = await response.text();
    window.updateActiveMenu(pageName);
    const renderer = window[`render${toPascalCase(pageName)}Page`];
    if (typeof renderer === 'function') renderer();
  } catch (error) {
    appContent.innerHTML = `<div class="rounded-lg border border-rose-200 bg-rose-50 p-6 text-rose-700">Gagal memuat halaman: ${error.message}</div>`;
  }
}

function toPascalCase(value) {
  return value
    .split('-')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join('');
}

function getMenuByPage(pageName) {
  return window.menus.find((item) => item.page === pageName) || window.menus[0];
}

function routePage() {
  const { page, query } = parseHash();
  const menu = getMenuByPage(page);
  window.currentPageQuery = query;
  loadPage(menu.page, menu.url);
}

function formatCurrency(amount) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: window.appData.businessSettings.currency,
    maximumFractionDigits: 0,
  }).format(amount);
}

function showToast(message) {
  const container = document.getElementById('toast-container');
  if (!container) return;
  const toast = document.createElement('div');
  toast.className = 'rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 shadow-soft';
  toast.textContent = message;
  container.appendChild(toast);
  setTimeout(() => toast.remove(), 3200);
}

function showModal(html) {
  const root = document.getElementById('modal-root');
  root.innerHTML = `
    <div class="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/40 p-4">
      <div class="w-full max-w-md rounded-lg bg-white p-5 shadow-soft">${html}</div>
    </div>
  `;
}

function closeModal() {
  document.getElementById('modal-root').innerHTML = '';
}

function today() {
  return '2026-06-06';
}

function getTransactionsByDate(date = today()) {
  return window.appData.transactions.filter((item) => item.date === date);
}

function getSummary(list = window.appData.transactions) {
  const income = list.filter((item) => item.type === 'income').reduce((sum, item) => sum + item.amount, 0);
  const expense = list.filter((item) => item.type === 'expense').reduce((sum, item) => sum + item.amount, 0);
  return { balance: income - expense, income, expense, profit: income - expense };
}

function renderBarChart(containerId, list) {
  const container = document.getElementById(containerId);
  if (!container) return;
  const maxAmount = Math.max(1, ...list.map((item) => item.amount));
  container.innerHTML = list
    .slice(-7)
    .map((item) => {
      const height = Math.max(18, Math.round((item.amount / maxAmount) * 210));
      const color = item.type === 'income' ? 'bg-emerald-500' : 'bg-rose-500';
      return `
        <div class="flex min-w-16 flex-1 flex-col items-center justify-end gap-2">
          <div class="w-full rounded-t-lg ${color}" style="height:${height}px"></div>
          <div class="text-center text-[11px] leading-tight text-slate-500">${item.category}<br>${item.date.slice(5)}</div>
        </div>
      `;
    })
    .join('');
}

function statusBadge(status) {
  return `<span class="rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700">${status === 'completed' ? 'Selesai' : status}</span>`;
}

function renderTransactionRows(list, containerId) {
  const container = document.getElementById(containerId);
  if (!container) return;
  if (!list.length) {
    container.innerHTML = `<tr><td colspan="7" class="px-4 py-8 text-center text-sm text-slate-500">Tidak ada transaksi.</td></tr>`;
    return;
  }
  container.innerHTML = list
    .map(
      (transaction) => `
        <tr>
          <td class="px-4 py-3 text-sm text-slate-700">${transaction.date}</td>
          <td class="px-4 py-3 text-sm text-slate-700">${transaction.category}</td>
          <td class="px-4 py-3 text-sm text-slate-700">${transaction.paymentMethod}</td>
          <td class="px-4 py-3 text-sm font-semibold ${transaction.type === 'income' ? 'text-emerald-700' : 'text-rose-700'}">${formatCurrency(transaction.amount)}</td>
          <td class="px-4 py-3 text-sm text-slate-500">${transaction.type === 'income' ? 'Pemasukan' : 'Pengeluaran'}</td>
          <td class="px-4 py-3 text-sm">${statusBadge(transaction.status)}</td>
          <td class="px-4 py-3 text-right text-sm">
            <button onclick="openTransactionDetail(${transaction.id})" class="mr-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700">Detail</button>
            <button onclick="openTransactionForm(${transaction.id})" class="mr-2 rounded-lg border border-sky-200 bg-sky-50 px-3 py-2 text-xs font-semibold text-sky-700">Edit</button>
            <button onclick="confirmDeleteTransaction(${transaction.id})" class="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">Hapus</button>
          </td>
        </tr>
      `
    )
    .join('');
}

function renderTransactionCards(list) {
  const container = document.getElementById('transaction-card-list');
  if (!container) return;
  container.innerHTML = list
    .map(
      (transaction) => `
        <article class="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
          <div class="flex items-start justify-between gap-3">
            <div>
              <div class="text-sm font-semibold text-slate-900">${transaction.category}</div>
              <div class="text-xs text-slate-500">${transaction.date} - ${transaction.paymentMethod}</div>
            </div>
            <div class="text-sm font-semibold ${transaction.type === 'income' ? 'text-emerald-700' : 'text-rose-700'}">${formatCurrency(transaction.amount)}</div>
          </div>
          <p class="mt-3 text-sm text-slate-600">${transaction.note || '-'}</p>
          <div class="mt-4 flex flex-wrap justify-end gap-2">
            <button onclick="openTransactionDetail(${transaction.id})" class="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold">Detail</button>
            <button onclick="openTransactionForm(${transaction.id})" class="rounded-lg border border-sky-200 bg-sky-50 px-3 py-2 text-xs font-semibold text-sky-700">Edit</button>
            <button onclick="confirmDeleteTransaction(${transaction.id})" class="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">Hapus</button>
          </div>
        </article>
      `
    )
    .join('');
}

function filterTransactions({ query = '', type = 'all', start = '', end = '' } = {}) {
  return window.appData.transactions.filter((transaction) => {
    const keyword = `${transaction.category} ${transaction.note} ${transaction.paymentMethod}`.toLowerCase();
    const matchesQuery = keyword.includes(query.toLowerCase());
    const matchesType = type === 'all' || transaction.type === type;
    const matchesStart = !start || transaction.date >= start;
    const matchesEnd = !end || transaction.date <= end;
    return matchesQuery && matchesType && matchesStart && matchesEnd;
  });
}

function openTransactionForm(id) {
  window.location.hash = id ? `transaction-form?id=${id}` : 'transaction-form';
}

function openTransactionDetail(id) {
  const transaction = window.appData.transactions.find((item) => item.id === id);
  if (!transaction) return;
  showModal(`
    <h2 class="text-lg font-semibold text-slate-950">Detail Transaksi</h2>
    <div class="mt-4 space-y-2 text-sm text-slate-700">
      <p><strong>Tanggal:</strong> ${transaction.date}</p>
      <p><strong>Tipe:</strong> ${transaction.type === 'income' ? 'Pemasukan' : 'Pengeluaran'}</p>
      <p><strong>Kategori:</strong> ${transaction.category}</p>
      <p><strong>Metode:</strong> ${transaction.paymentMethod}</p>
      <p><strong>Nominal:</strong> ${formatCurrency(transaction.amount)}</p>
      <p><strong>Catatan:</strong> ${transaction.note || '-'}</p>
    </div>
    <div class="mt-5 text-right"><button onclick="closeModal()" class="rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white">Tutup</button></div>
  `);
}

function confirmDeleteTransaction(id) {
  const transaction = window.appData.transactions.find((item) => item.id === id);
  if (!transaction) return;
  showModal(`
    <h2 class="text-lg font-semibold text-slate-950">Hapus Transaksi</h2>
    <p class="mt-3 text-sm text-slate-600">Hapus ${transaction.category} sebesar ${formatCurrency(transaction.amount)}?</p>
    <div class="mt-5 flex justify-end gap-2">
      <button onclick="closeModal()" class="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold">Batal</button>
      <button onclick="deleteTransaction(${id})" class="rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white">Hapus</button>
    </div>
  `);
}

function deleteTransaction(id) {
  window.appData.transactions = window.appData.transactions.filter((item) => item.id !== id);
  closeModal();
  showToast('Transaksi berhasil dihapus.');
  routePage();
}

function renderDashboardPage() {
  const dayTransactions = getTransactionsByDate();
  const allSummary = getSummary();
  const daySummary = getSummary(dayTransactions);
  document.getElementById('total-balance').textContent = formatCurrency(allSummary.balance);
  document.getElementById('total-income').textContent = formatCurrency(daySummary.income);
  document.getElementById('total-expense').textContent = formatCurrency(daySummary.expense);
  document.getElementById('total-profit').textContent = formatCurrency(daySummary.profit);
  renderBarChart('cashflow-chart', window.appData.transactions);

  const listContainer = document.getElementById('recent-transactions');
  listContainer.innerHTML = window.appData.transactions
    .slice(0, 4)
    .map(
      (transaction) => `
        <article class="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
          <div class="flex items-center justify-between gap-4">
            <div>
              <div class="text-sm font-semibold text-slate-900">${transaction.category}</div>
              <div class="text-xs text-slate-500">${transaction.date} - ${transaction.paymentMethod}</div>
            </div>
            <div class="text-sm font-semibold ${transaction.type === 'income' ? 'text-emerald-700' : 'text-rose-700'}">${formatCurrency(transaction.amount)}</div>
          </div>
          <p class="mt-3 text-sm text-slate-600">${transaction.note || '-'}</p>
          <button onclick="openTransactionDetail(${transaction.id})" class="mt-4 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700">Detail</button>
        </article>
      `
    )
    .join('');
}

function renderTransactionsPage() {
  const searchInput = document.getElementById('transaction-search');
  const filters = Array.from(document.querySelectorAll('[data-filter-type]'));
  const updateList = () => {
    const selectedType = filters.find((button) => button.classList.contains('bg-emerald-50'))?.dataset.filterType || 'all';
    const list = filterTransactions({ query: searchInput.value, type: selectedType });
    renderTransactionRows(list, 'transaction-table-body');
    renderTransactionCards(list);
  };
  filters.forEach((button) => {
    button.addEventListener('click', () => {
      filters.forEach((item) => item.classList.remove('bg-emerald-50', 'text-emerald-700'));
      button.classList.add('bg-emerald-50', 'text-emerald-700');
      updateList();
    });
  });
  filters[0]?.click();
  searchInput.addEventListener('input', updateList);
}

function renderTransactionFormPage() {
  const form = document.getElementById('transaction-form');
  const formTitle = document.getElementById('transaction-form-title');
  const typeInput = document.getElementById('transaction-type');
  const amountInput = document.getElementById('transaction-amount');
  const categoryInput = document.getElementById('transaction-category');
  const paymentInput = document.getElementById('transaction-payment');
  const dateInput = document.getElementById('transaction-date');
  const noteInput = document.getElementById('transaction-note');
  const transactionId = window.currentPageQuery.get('id');
  const transaction = window.appData.transactions.find((item) => item.id === Number(transactionId));

  categoryInput.innerHTML = '<option value="">Pilih kategori</option>' + window.appData.categories.map((category) => `<option value="${category.name}">${category.name}</option>`).join('');
  paymentInput.innerHTML = '<option value="">Pilih metode</option>' + window.appData.paymentMethods.filter((method) => method.isActive).map((method) => `<option value="${method.name}">${method.name}</option>`).join('');

  if (transaction) {
    formTitle.textContent = 'Edit Transaksi';
    typeInput.value = transaction.type;
    amountInput.value = transaction.amount;
    categoryInput.value = transaction.category;
    paymentInput.value = transaction.paymentMethod;
    dateInput.value = transaction.date;
    noteInput.value = transaction.note;
  } else {
    dateInput.value = today();
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const amount = Number(amountInput.value);
    if (!amount || !dateInput.value || !categoryInput.value || !paymentInput.value) {
      showToast('Lengkapi nominal, tanggal, kategori, dan metode pembayaran.');
      return;
    }
    const payload = {
      type: typeInput.value,
      amount,
      category: categoryInput.value,
      paymentMethod: paymentInput.value,
      date: dateInput.value,
      note: noteInput.value,
      status: 'completed',
    };
    if (transaction) {
      window.appData.transactions = window.appData.transactions.map((item) => (item.id === transaction.id ? { ...item, ...payload } : item));
      showToast('Transaksi berhasil diperbarui.');
    } else {
      const nextId = Math.max(0, ...window.appData.transactions.map((item) => item.id)) + 1;
      window.appData.transactions.unshift({ id: nextId, ...payload });
      showToast('Transaksi baru berhasil disimpan.');
    }
    window.location.hash = 'transactions';
  });
  document.getElementById('transaction-cancel').addEventListener('click', () => {
    window.location.hash = 'transactions';
  });
}

function countTransactionsBy(field, value) {
  return window.appData.transactions.filter((item) => item[field] === value).length;
}

function renderCategoriesPage() {
  const filters = Array.from(document.querySelectorAll('[data-category-filter]'));
  const render = (type = 'all') => {
    const list = window.appData.categories.filter((category) => type === 'all' || category.type === type);
    document.getElementById('categories-list').innerHTML = list
      .map(
        (category) => `
          <tr class="border-b border-slate-100 last:border-b-0">
            <td class="px-4 py-3 text-sm text-slate-700">${category.name}</td>
            <td class="px-4 py-3 text-sm text-slate-700">${category.type === 'income' ? 'Pemasukan' : 'Pengeluaran'}</td>
            <td class="px-4 py-3 text-sm text-slate-500">${category.isDefault ? 'Default' : 'Custom'}</td>
            <td class="px-4 py-3 text-sm text-slate-700">${countTransactionsBy('category', category.name)}</td>
            <td class="px-4 py-3 text-right text-sm">
              <button onclick="openCategoryModal(${category.id})" class="mr-2 rounded-lg border border-sky-200 bg-sky-50 px-3 py-2 text-xs font-semibold text-sky-700">Edit</button>
              <button onclick="confirmDeleteCategory(${category.id})" class="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700" ${category.isDefault ? 'disabled' : ''}>Hapus</button>
            </td>
          </tr>
        `
      )
      .join('');
  };
  filters.forEach((button) => {
    button.addEventListener('click', () => {
      filters.forEach((item) => item.classList.remove('bg-emerald-50', 'text-emerald-700'));
      button.classList.add('bg-emerald-50', 'text-emerald-700');
      render(button.dataset.categoryFilter);
    });
  });
  filters[0]?.click();
}

function openCategoryModal(id) {
  const category = window.appData.categories.find((item) => item.id === id);
  showModal(`
    <h2 class="text-lg font-semibold text-slate-950">${category ? 'Edit' : 'Tambah'} Kategori</h2>
    <form id="category-form" class="mt-4 space-y-4">
      <input id="category-name" value="${category?.name || ''}" placeholder="Nama kategori" class="w-full rounded-xl border border-slate-200 px-4 py-2 text-sm" required />
      <select id="category-type" class="w-full rounded-xl border border-slate-200 px-4 py-2 text-sm">
        <option value="income" ${category?.type === 'income' ? 'selected' : ''}>Pemasukan</option>
        <option value="expense" ${category?.type === 'expense' ? 'selected' : ''}>Pengeluaran</option>
      </select>
      <div class="flex justify-end gap-2">
        <button type="button" onclick="closeModal()" class="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold">Batal</button>
        <button class="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white">Simpan</button>
      </div>
    </form>
  `);
  document.getElementById('category-form').addEventListener('submit', (event) => {
    event.preventDefault();
    const payload = { name: document.getElementById('category-name').value, type: document.getElementById('category-type').value };
    if (category) {
      Object.assign(category, payload);
    } else {
      window.appData.categories.push({ id: Date.now(), ...payload, isDefault: false });
    }
    closeModal();
    showToast('Kategori disimpan.');
    routePage();
  });
}

function confirmDeleteCategory(id) {
  const category = window.appData.categories.find((item) => item.id === id);
  if (!category || category.isDefault) {
    showToast('Kategori default tidak boleh dihapus.');
    return;
  }
  showModal(`
    <h2 class="text-lg font-semibold text-slate-950">Hapus Kategori</h2>
    <p class="mt-3 text-sm text-slate-600">Hapus kategori ${category.name}?</p>
    <div class="mt-5 flex justify-end gap-2">
      <button onclick="closeModal()" class="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold">Batal</button>
      <button onclick="deleteCategory(${id})" class="rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white">Hapus</button>
    </div>
  `);
}

function deleteCategory(id) {
  window.appData.categories = window.appData.categories.filter((item) => item.id !== id);
  closeModal();
  showToast('Kategori dihapus.');
  routePage();
}

function renderPaymentMethodsPage() {
  document.getElementById('payment-methods-list').innerHTML = window.appData.paymentMethods
    .map(
      (method) => `
        <tr class="border-b border-slate-100 last:border-b-0">
          <td class="px-4 py-3 text-sm text-slate-700">${method.name}</td>
          <td class="px-4 py-3 text-sm text-slate-500">${method.label}</td>
          <td class="px-4 py-3 text-sm"><span class="rounded-full ${method.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'} px-3 py-1 text-xs font-medium">${method.isActive ? 'Aktif' : 'Nonaktif'}</span></td>
          <td class="px-4 py-3 text-sm text-slate-700">${countTransactionsBy('paymentMethod', method.name)}</td>
          <td class="px-4 py-3 text-right text-sm">
            <button onclick="togglePaymentMethod(${method.id})" class="mr-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold">${method.isActive ? 'Nonaktifkan' : 'Aktifkan'}</button>
            <button onclick="openPaymentMethodModal(${method.id})" class="mr-2 rounded-lg border border-sky-200 bg-sky-50 px-3 py-2 text-xs font-semibold text-sky-700">Edit</button>
            <button onclick="confirmDeletePaymentMethod(${method.id})" class="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700" ${method.isDefault ? 'disabled' : ''}>Hapus</button>
          </td>
        </tr>
      `
    )
    .join('');
}

function openPaymentMethodModal(id) {
  const method = window.appData.paymentMethods.find((item) => item.id === id);
  showModal(`
    <h2 class="text-lg font-semibold text-slate-950">${method ? 'Edit' : 'Tambah'} Metode Pembayaran</h2>
    <form id="payment-form" class="mt-4 space-y-4">
      <input id="payment-name" value="${method?.name || ''}" placeholder="Nama metode" class="w-full rounded-xl border border-slate-200 px-4 py-2 text-sm" required />
      <input id="payment-label" value="${method?.label || ''}" placeholder="Label singkat" class="w-full rounded-xl border border-slate-200 px-4 py-2 text-sm" required />
      <div class="flex justify-end gap-2">
        <button type="button" onclick="closeModal()" class="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold">Batal</button>
        <button class="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white">Simpan</button>
      </div>
    </form>
  `);
  document.getElementById('payment-form').addEventListener('submit', (event) => {
    event.preventDefault();
    const payload = { name: document.getElementById('payment-name').value, label: document.getElementById('payment-label').value };
    if (method) {
      Object.assign(method, payload);
    } else {
      window.appData.paymentMethods.push({ id: Date.now(), ...payload, isDefault: false, isActive: true });
    }
    closeModal();
    showToast('Metode pembayaran disimpan.');
    routePage();
  });
}

function togglePaymentMethod(id) {
  const method = window.appData.paymentMethods.find((item) => item.id === id);
  method.isActive = !method.isActive;
  showToast('Status metode pembayaran diperbarui.');
  routePage();
}

function confirmDeletePaymentMethod(id) {
  const method = window.appData.paymentMethods.find((item) => item.id === id);
  if (!method || method.isDefault) {
    showToast('Metode default tidak boleh dihapus.');
    return;
  }
  showModal(`
    <h2 class="text-lg font-semibold text-slate-950">Hapus Metode</h2>
    <p class="mt-3 text-sm text-slate-600">Hapus metode ${method.name}?</p>
    <div class="mt-5 flex justify-end gap-2">
      <button onclick="closeModal()" class="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold">Batal</button>
      <button onclick="deletePaymentMethod(${id})" class="rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white">Hapus</button>
    </div>
  `);
}

function deletePaymentMethod(id) {
  window.appData.paymentMethods = window.appData.paymentMethods.filter((item) => item.id !== id);
  closeModal();
  showToast('Metode pembayaran dihapus.');
  routePage();
}

function renderReportsPage() {
  const renderReport = () => {
    const list = filterTransactions({ start: document.getElementById('report-start').value, end: document.getElementById('report-end').value });
    const summary = getSummary(list);
    document.getElementById('report-summary').innerHTML = `
      <div class="grid gap-4 sm:grid-cols-3">
        <div class="rounded-lg border border-slate-200 bg-white p-5 shadow-sm"><div class="text-sm text-slate-500">Total Pemasukan</div><div class="mt-3 text-2xl font-semibold text-emerald-700">${formatCurrency(summary.income)}</div></div>
        <div class="rounded-lg border border-slate-200 bg-white p-5 shadow-sm"><div class="text-sm text-slate-500">Total Pengeluaran</div><div class="mt-3 text-2xl font-semibold text-rose-700">${formatCurrency(summary.expense)}</div></div>
        <div class="rounded-lg border border-slate-200 bg-white p-5 shadow-sm"><div class="text-sm text-slate-500">Selisih Cashflow</div><div class="mt-3 text-2xl font-semibold text-slate-950">${formatCurrency(summary.profit)}</div></div>
      </div>
    `;
    renderBarChart('report-chart', list);
    renderTransactionRows(list, 'report-table-body');
  };
  document.getElementById('report-filter').addEventListener('click', renderReport);
  document.getElementById('report-reset').addEventListener('click', () => {
    document.getElementById('report-start').value = '';
    document.getElementById('report-end').value = '';
    renderReport();
  });
  renderReport();
}

function renderSettingsPage() {
  const settings = window.appData.businessSettings;
  const form = document.getElementById('settings-form');
  const businessName = document.getElementById('business-name');
  const currencyInput = document.getElementById('currency');
  const dateFormat = document.getElementById('date-format');
  const monthlyTarget = document.getElementById('monthly-target');
  const themeSelect = document.getElementById('theme');

  const fill = () => {
    businessName.value = settings.businessName;
    currencyInput.value = settings.currency;
    dateFormat.value = settings.dateFormat;
    monthlyTarget.value = settings.monthlyTarget;
    themeSelect.value = settings.theme;
  };
  fill();
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    Object.assign(settings, {
      businessName: businessName.value,
      currency: currencyInput.value,
      dateFormat: dateFormat.value,
      monthlyTarget: Number(monthlyTarget.value),
      theme: themeSelect.value,
    });
    showToast('Pengaturan disimpan.');
  });
  document.getElementById('settings-reset').addEventListener('click', fill);
}

window.showToast = showToast;
window.closeModal = closeModal;
window.openTransactionForm = openTransactionForm;
window.openTransactionDetail = openTransactionDetail;
window.confirmDeleteTransaction = confirmDeleteTransaction;
window.deleteTransaction = deleteTransaction;
window.openCategoryModal = openCategoryModal;
window.confirmDeleteCategory = confirmDeleteCategory;
window.deleteCategory = deleteCategory;
window.openPaymentMethodModal = openPaymentMethodModal;
window.togglePaymentMethod = togglePaymentMethod;
window.confirmDeletePaymentMethod = confirmDeletePaymentMethod;
window.deletePaymentMethod = deletePaymentMethod;
window.renderDashboardPage = renderDashboardPage;
window.renderTransactionsPage = renderTransactionsPage;
window.renderTransactionFormPage = renderTransactionFormPage;
window.renderCategoriesPage = renderCategoriesPage;
window.renderPaymentMethodsPage = renderPaymentMethodsPage;
window.renderReportsPage = renderReportsPage;
window.renderSettingsPage = renderSettingsPage;

window.addEventListener('hashchange', routePage);
window.addEventListener('DOMContentLoaded', routePage);
