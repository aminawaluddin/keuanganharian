const menus = [
  { label: 'Dashboard', page: 'dashboard', url: 'pages/dashboard.html', icon: 'DB' },
  { label: 'Transaksi', page: 'transactions', url: 'pages/transactions.html', icon: 'TR' },
  { label: 'Tambah Transaksi', page: 'transaction-form', url: 'pages/transaction-form.html', icon: '+' },
  { label: 'Kategori', page: 'categories', url: 'pages/categories.html', icon: 'KG' },
  { label: 'Metode Bayar', page: 'payment-methods', url: 'pages/payment-methods.html', icon: 'MB' },
  { label: 'Laporan', page: 'reports', url: 'pages/reports.html', icon: 'LP' },
  { label: 'Pengaturan', page: 'settings', url: 'pages/settings.html', icon: 'PG' },
];

function createMenuItem(menu) {
  return `
    <a href="#${menu.page}" data-menu-item="${menu.page}" class="flex items-center gap-3 rounded-xl px-4 py-3 text-slate-700 transition hover:bg-slate-50 hover:text-slate-900">
      <span class="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-xs font-semibold">${menu.icon}</span>
      <span>${menu.label}</span>
    </a>
  `;
}

function renderMenu() {
  const sidebar = document.querySelector('#sidebar nav');
  const mobileNav = document.querySelector('#mobile-nav');
  if (!sidebar || !mobileNav) return;

  sidebar.innerHTML = menus.map((menu) => createMenuItem(menu)).join('');
  mobileNav.innerHTML = `
    <div class="grid grid-cols-4 gap-2">
      ${menus
        .slice(0, 4)
        .map(
          (menu) =>
            `<a href="#${menu.page}" data-menu-item="${menu.page}" class="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-white px-3 py-2 text-center text-xs text-slate-600 transition hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-700"><span class="font-semibold">${menu.icon}</span><span class="mt-1">${menu.label}</span></a>`
        )
        .join('')}
    </div>
  `;

  updateActiveMenu(getCurrentPage());
}

function getCurrentPage() {
  const hash = window.location.hash.slice(1);
  return hash.split('?')[0] || 'dashboard';
}

function updateActiveMenu(activePage) {
  document.querySelectorAll('[data-menu-item]').forEach((item) => {
    const page = item.getAttribute('data-menu-item');
    if (page === activePage) {
      item.classList.add('bg-emerald-50', 'text-emerald-700', 'border', 'border-emerald-200');
      item.classList.remove('text-slate-700');
    } else {
      item.classList.remove('bg-emerald-50', 'text-emerald-700', 'border', 'border-emerald-200');
      item.classList.add('text-slate-700');
    }
  });
}

window.menus = menus;
window.updateActiveMenu = updateActiveMenu;
window.getCurrentPage = getCurrentPage;

document.addEventListener('DOMContentLoaded', renderMenu);
