// Load & Simpan Data ke LocalStorage agar sinkron antara Halaman Pelanggan & Halaman Admin
let storeDB = JSON.parse(localStorage.getItem('nusantaraShopCloudDB')) || defaultData;
let keranjang = JSON.parse(localStorage.getItem('nusantaraShopCart')) || [];
let checkoutItems = [];
let kategoriAktif = 'semua';
let isAdminMode = false;
let admEditCtx = { kategori: '', id: null };
let barChartObj = null, payChartObj = null;

const KATEGORI_LIST = [
    { key: 'kemeja', label: 'Kemeja', color: 'primary', icon: 'fa-shirt' },
    { key: 'kaos', label: 'Kaos & Polo', color: 'info', icon: 'fa-tshirt' },
    { key: 'celana', label: 'Celana', color: 'success', icon: 'fa-socks' },
    { key: 'jaket', label: 'Jaket', color: 'warning', icon: 'fa-vest' },
    { key: 'dress', label: 'Dress', color: 'danger', icon: 'fa-female' },
    { key: 'rok', label: 'Rok', color: 'secondary', icon: 'fa-person-dress' },
    { key: 'sweater', label: 'Sweater', color: 'dark', icon: 'fa-mitten' },
    { key: 'batik', label: 'Batik & Kebaya', color: 'primary', icon: 'fa-crown' }
];

function saveDB() {
    localStorage.setItem('nusantaraShopCloudDB', JSON.stringify(storeDB));
    renderSemua();
}

function saveCart() {
    localStorage.setItem('nusantaraShopCart', JSON.stringify(keranjang));
    updateUIKeranjang();
}

// ==================== SWITCH MODE PELANGGAN <-> ADMIN ====================
function toggleModeAplikasi() {
    isAdminMode = !isAdminMode;
    const vPelanggan = document.getElementById('viewPelanggan');
    const vAdmin = document.getElementById('viewAdmin');
    const searchHeader = document.getElementById('shopeeSearchHeader');
    const btnSwitch = document.getElementById('btnModeSwitch');

    if (isAdminMode) {
        vPelanggan.classList.add('d-none');
        searchHeader.classList.add('d-none');
        vAdmin.classList.remove('d-none');
        btnSwitch.innerHTML = '<i class="fas fa-store me-1"></i> Kembali ke Toko Pelanggan';
    } else {
        vPelanggan.classList.remove('d-none');
        searchHeader.classList.remove('d-none');
        vAdmin.classList.add('d-none');
        btnSwitch.innerHTML = '<i class="fas fa-user-shield me-1"></i> Mode Admin / Laporan PDF';
        renderKatalogShopee();
    }
}

function loginAdmin(e) {
    e.preventDefault();
    document.getElementById('adminLoginGate').classList.add('d-none');
    document.getElementById('adminDashboardContent').classList.remove('d-none');
    renderAdminDashboard();
}

function bukaTabAdmin(tab, btn) {
    document.querySelectorAll('.adm-sec').forEach(el => el.classList.add('d-none'));
    document.getElementById('adm-' + tab).classList.remove('d-none');
    document.querySelectorAll('.admin-tab-btn').forEach(b => {
        b.classList.remove('btn-light', 'text-dark');
        if (!b.classList.contains('btn-warning')) b.classList.add('btn-outline-light');
    });
    if (!btn.classList.contains('btn-warning')) {
        btn.classList.remove('btn-outline-light');
        btn.classList.add('btn-light', 'text-dark');
    }
    if (tab === 'dash') renderAdminDashboard();
    if (tab === 'stok') render8TabelAdmin();
    if (tab === 'pesanan') renderTabelAdminTransaksi();
    if (tab === 'pdf') renderLaporanPDF();
}

// ==================== KATALOG E-COMMERCE PELANGGAN (ALA SHOPEE) ====================
function getSemuaProdukGabungan() {
    let all = [];
    KATEGORI_LIST.forEach(cat => {
        (storeDB[cat.key] || []).forEach(item => {
            all.push({ ...item, kategoriKey: cat.key, kategoriNama: cat.label });
        });
    });
    return all;
}

function filterKategoriShopee(katKey, el = null) {
    kategoriAktif = katKey;
    if (el) {
        document.querySelectorAll('.cat-chip').forEach(c => c.classList.remove('active'));
        el.classList.add('active');
    }
    renderKatalogShopee();
}

function cariProdukShopee() {
    renderKatalogShopee();
}

function renderKatalogShopee() {
    const grid = document.getElementById('gridProdukShopee');
    const keyword = document.getElementById('inputCariShopee').value.toLowerCase();
    let list = getSemuaProdukGabungan();

    if (kategoriAktif !== 'semua') {
        list = list.filter(p => p.kategoriKey === kategoriAktif);
    }
    if (keyword) {
        list = list.filter(p => p.nama.toLowerCase().includes(keyword) || p.kategoriNama.toLowerCase().includes(keyword) || (p.bahan && p.bahan.toLowerCase().includes(keyword)));
    }

    document.getElementById('labelJumlahKatalog').innerText = `Menampilkan ${list.length} pakaian tersedia`;
    grid.innerHTML = '';

    if (list.length === 0) {
        grid.innerHTML = `<div class="col-12 text-center py-5 bg-white rounded"><i class="fas fa-search fa-3x text-muted mb-3"></i><h5>Produk tidak ditemukan</h5></div>`;
        return;
    }

    list.forEach(p => {
        const habis = p.stok <= 0;
        const mediaHtml = p.gambar
            ? `<img src="${p.gambar}" alt="${p.nama}" onerror="this.style.display='none'; this.nextElementSibling.style.display='inline-block';">
               <i class="fas ${p.icon || 'fa-shirt'} fa-4x" style="display:none; color:${p.warnaIcon || '#ee4d2d'};"></i>`
            : `<i class="fas ${p.icon || 'fa-shirt'} fa-4x" style="color:${p.warnaIcon || '#ee4d2d'};"></i>`;

        grid.innerHTML += `
            <div class="col-6 col-md-4 col-lg-3">
                <div class="product-card">
                    <div class="product-img-box" style="background:${p.warnaBg || '#f1f5f9'};">
                        <span class="badge-mall">Star+ | ${p.kategoriNama}</span>
                        <span class="badge-stok">Stok: ${p.stok}</span>
                        ${mediaHtml}
                    </div>
                    <div class="product-price-under-img">
                        Rp ${Number(p.harga).toLocaleString('id-ID')}
                    </div>
                    <div class="p-2 p-md-3 d-flex flex-column flex-grow-1">
                        <div class="product-title fw-semibold mb-1" title="${p.nama}">${p.nama}</div>
                        <div class="small text-muted mb-2">Ukuran: <b>${p.ukuran}</b> • ${p.bahan || ''}</div>
                        <div class="mt-auto">
                            <div class="d-flex justify-content-between align-items-center text-muted mb-2" style="font-size:0.75rem;">
                                <span><i class="fas fa-star text-warning"></i> ${p.rating || '4.9'}</span>
                                <span>${p.terjual || 50}+ Terjual</span>
                            </div>
                            <div class="d-flex gap-1">
                                <button class="btn btn-keranjang flex-fill py-1" ${habis?'disabled':''} onclick="tambahKeKeranjang('${p.kategoriKey}', ${p.id})" title="Tambah ke Keranjang">
                                    <i class="fas fa-cart-plus"></i> +Keranjang
                                </button>
                                <button class="btn btn-beli-langsung flex-fill py-1" ${habis?'disabled':''} onclick="beliLangsung('${p.kategoriKey}', ${p.id})">
                                    Beli Langsung
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>`;
    });
}

// ==================== KERANJANG & BELI LANGSUNG ====================
function tambahKeKeranjang(katKey, id) {
    const prod = storeDB[katKey].find(x => x.id === id);
    if (!prod || prod.stok <= 0) return alert('Maaf, stok produk habis.');

    const existing = keranjang.find(c => c.id === id && c.kategoriKey === katKey);
    if (existing) {
        if (existing.qty < prod.stok) existing.qty += 1;
        else return alert('Jumlah melebihi stok tersedia!');
    } else {
        keranjang.push({ id: prod.id, kategoriKey: katKey, kategoriNama: katKey.toUpperCase(), nama: prod.nama, harga: prod.harga, ukuran: prod.ukuran, qty: 1 });
    }
    saveCart();
    // Notifikasi singkat
    const toast = document.createElement('div');
    toast.className = 'position-fixed bottom-0 end-0 m-3 alert alert-success shadow fw-bold';
    toast.style.zIndex = 9999;
    toast.innerHTML = `<i class="fas fa-check-circle me-1"></i> "${prod.nama}" ditambahkan ke Keranjang!`;
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 2200);
}

function updateUIKeranjang() {
    const totalItem = keranjang.reduce((s, c) => s + c.qty, 0);
    const totalHarga = keranjang.reduce((s, c) => s + (c.harga * c.qty), 0);

    document.getElementById('badgeKeranjang').innerText = totalItem;
    document.getElementById('cartCountHeader').innerText = totalItem;
    document.getElementById('btnCheckoutCount').innerText = totalItem;
    document.getElementById('totalHargaKeranjang').innerText = 'Rp ' + totalHarga.toLocaleString('id-ID');

    const listEl = document.getElementById('listKeranjang');
    if (keranjang.length === 0) {
        listEl.innerHTML = `<div class="text-center text-muted py-5"><i class="fas fa-shopping-basket fa-3x mb-2"></i><p>Keranjang belanja masih kosong</p></div>`;
        return;
    }

    listEl.innerHTML = '';
    keranjang.forEach((c, idx) => {
        listEl.innerHTML += `
            <div class="border rounded p-2 mb-2 bg-light">
                <div class="d-flex justify-content-between">
                    <div class="fw-bold small">${c.nama}</div>
                    <button class="btn btn-sm text-danger p-0" onclick="hapusItemKeranjang(${idx})"><i class="fas fa-trash"></i></button>
                </div>
                <div class="small text-muted">Ukuran: ${c.ukuran} | Rp ${c.harga.toLocaleString('id-ID')}</div>
                <div class="d-flex justify-content-between align-items-center mt-2">
                    <div class="btn-group btn-group-sm">
                        <button class="btn btn-outline-secondary" onclick="ubahQtyKeranjang(${idx}, -1)">-</button>
                        <button class="btn btn-light fw-bold" disabled>${c.qty}</button>
                        <button class="btn btn-outline-secondary" onclick="ubahQtyKeranjang(${idx}, 1)">+</button>
                    </div>
                    <span class="fw-bold text-danger small">Rp ${(c.harga * c.qty).toLocaleString('id-ID')}</span>
                </div>
            </div>`;
    });
}

function ubahQtyKeranjang(idx, delta) {
    keranjang[idx].qty += delta;
    if (keranjang[idx].qty <= 0) keranjang.splice(idx, 1);
    saveCart();
}

function hapusItemKeranjang(idx) {
    keranjang.splice(idx, 1);
    saveCart();
}

function beliLangsung(katKey, id) {
    const prod = storeDB[katKey].find(x => x.id === id);
    if (!prod || prod.stok <= 0) return alert('Stok habis!');
    checkoutItems = [{ id: prod.id, kategoriKey: katKey, kategoriNama: katKey.charAt(0).toUpperCase() + katKey.slice(1), nama: prod.nama, harga: prod.harga, ukuran: prod.ukuran, qty: 1, dariKeranjang: false }];
    bukaModalCheckout();
}

function checkoutDariKeranjang() {
    if (keranjang.length === 0) return alert('Keranjang belanja Anda masih kosong!');
    checkoutItems = keranjang.map(c => ({ ...c, kategoriNama: c.kategoriKey.charAt(0).toUpperCase() + c.kategoriKey.slice(1), dariKeranjang: true }));
    const offcanvasEl = bootstrap.Offcanvas.getInstance(document.getElementById('offcanvasKeranjang'));
    if (offcanvasEl) offcanvasEl.hide();
    bukaModalCheckout();
}

function bukaModalCheckout() {
    let summaryHtml = '';
    let total = 0;
    checkoutItems.forEach((item, i) => {
        const sub = item.harga * item.qty;
        total += sub;
        summaryHtml += `
            <div class="d-flex justify-content-between align-items-center ${i>0?'border-top pt-2 mt-2':''}">
                <div>
                    <div class="fw-bold small">${item.nama} <span class="badge bg-secondary">${item.kategoriNama}</span></div>
                    <div class="small text-muted">Ukuran: ${item.ukuran} • ${item.qty} x Rp ${item.harga.toLocaleString('id-ID')}</div>
                </div>
                <div class="fw-bold text-danger">Rp ${sub.toLocaleString('id-ID')}</div>
            </div>`;
    });
    document.getElementById('checkoutItemSummary').innerHTML = summaryHtml;
    document.getElementById('checkoutTotalTagihan').innerText = 'Rp ' + total.toLocaleString('id-ID');
    new bootstrap.Modal(document.getElementById('modalCheckout')).show();
}

function pilihMetodeBayar(metode, el) {
    document.getElementById('selectedPaymentMethod').value = metode;
    document.querySelectorAll('.pay-option').forEach(opt => opt.classList.remove('selected'));
    el.classList.add('selected');
}

function prosesBayarSekarang(e) {
    e.preventDefault();
    const nama = document.getElementById('chkNama').value;
    const hp = document.getElementById('chkHp').value;
    const alamat = document.getElementById('chkAlamat').value;
    const metode = document.getElementById('selectedPaymentMethod').value;
    const tgl = new Date().toISOString().slice(0, 10);

    // Simpan pelanggan baru jika belum ada
    if (!storeDB.pelanggan.some(p => p.nama.toLowerCase() === nama.toLowerCase())) {
        storeDB.pelanggan.push({ id: Date.now(), kode: 'PLG-' + Math.floor(100 + Math.random()*900), nama, noHp: hp, alamat });
    }

    // Catat transaksi & kurangi stok produk
    checkoutItems.forEach(item => {
        const prod = storeDB[item.kategoriKey].find(p => p.id === item.id);
        if (prod) {
            prod.stok = Math.max(0, prod.stok - item.qty);
            prod.terjual = (prod.terjual || 0) + item.qty;
        }
        storeDB.transaksi.unshift({
            id: Date.now() + Math.floor(Math.random()*1000),
            noFaktur: 'SHP-' + Math.floor(100000 + Math.random()*900000),
            tanggal: tgl,
            pelanggan: nama,
            noHp: hp,
            alamat: alamat,
            kategori: item.kategoriNama,
            produk: item.nama,
            qty: item.qty,
            metodeBayar: metode,
            statusBayar: metode.includes('COD') ? 'Bayar saat Kurir Tiba' : 'Menunggu Verifikasi / Lunas',
            total: item.harga * item.qty
        });
    });

    if (checkoutItems[0]?.dariKeranjang) {
        keranjang = [];
        saveCart();
    }

    bootstrap.Modal.getInstance(document.getElementById('modalCheckout')).hide();
    saveDB();
    alert(`Pesanan Berhasil Dibuat!
Metode Pembayaran: ${metode}
Pesanan Anda langsung tercatat di sistem dan laporan toko.`);
    bukaModalPesananSaya();
}

function bukaModalPesananSaya() {
    const body = document.getElementById('bodyPesananSaya');
    body.innerHTML = storeDB.transaksi.map(t => `
        <div class="border rounded p-3 mb-2 bg-light">
            <div class="d-flex justify-content-between align-items-center mb-1">
                <span class="fw-bold text-danger">${t.noFaktur} • ${t.tanggal}</span>
                <span class="badge bg-success">${t.metodeBayar}</span>
            </div>
            <div class="fw-bold">${t.produk} (${t.qty} pcs)</div>
            <div class="small text-muted">Penerima: ${t.pelanggan} (${t.alamat || 'Kupang'})</div>
            <div class="text-end fw-bold text-danger mt-1">Total: Rp ${Number(t.total).toLocaleString('id-ID')}</div>
        </div>
    `).join('');
    new bootstrap.Modal(document.getElementById('modalPesananSaya')).show();
}

// ==================== PANEL ADMIN (8 TABEL, CRUD & LAPORAN PDF) ====================
function renderAdminDashboard() {
    let totalStok = 0, totalVarian = 0;
    KATEGORI_LIST.forEach(c => {
        const arr = storeDB[c.key] || [];
        totalVarian += arr.length;
        totalStok += arr.reduce((s, i) => s + Number(i.stok), 0);
    });
    const omzet = storeDB.transaksi.reduce((s, t) => s + Number(t.total), 0);

    document.getElementById('admStokTotal').innerText = totalStok + ' Pcs';
    document.getElementById('admVarianTotal').innerText = totalVarian + ' Item';
    document.getElementById('admTrxTotal').innerText = storeDB.transaksi.length;
    document.getElementById('admOmzetTotal').innerText = 'Rp ' + omzet.toLocaleString('id-ID');

    const ctx1 = document.getElementById('admBarChart');
    if (barChartObj) barChartObj.destroy();
    barChartObj = new Chart(ctx1, {
        type: 'bar',
        data: {
            labels: KATEGORI_LIST.map(c => c.label),
            datasets: [{ label: 'Stok Tersedia', data: KATEGORI_LIST.map(c => storeDB[c.key].reduce((s, i) => s + Number(i.stok), 0)), backgroundColor: '#ee4d2d', borderRadius: 6 }]
        },
        options: { plugins: { legend: { display: false } } }
    });

    const codCount = storeDB.transaksi.filter(t => t.metodeBayar.includes('COD')).length;
    const tfCount = storeDB.transaksi.filter(t => t.metodeBayar.includes('Transfer')).length;
    const ewCount = storeDB.transaksi.filter(t => t.metodeBayar.includes('E-Wallet')).length;
    const tunaiCount = storeDB.transaksi.filter(t => t.metodeBayar.includes('Tunai')).length;

    const ctx2 = document.getElementById('admPayChart');
    if (payChartObj) payChartObj.destroy();
    payChartObj = new Chart(ctx2, {
        type: 'doughnut',
        data: {
            labels: ['COD', 'Transfer Bank', 'E-Wallet (DANA/GoPay)', 'Tunai'],
            datasets: [{ data: [codCount, tfCount, ewCount, tunaiCount], backgroundColor: ['#ee4d2d', '#16327a', '#0ea5e9', '#16a34a'] }]
        }
    });
}

function render8TabelAdmin() {
    const wadah = document.getElementById('wadah8TabelAdmin');
    wadah.innerHTML = '';
    KATEGORI_LIST.forEach((cat, i) => {
        const items = storeDB[cat.key] || [];
        const rows = items.map((p, idx) => `
            <tr>
                <td>${idx + 1}</td>
                <td><b>${p.nama}</b><br><small class="text-muted">${p.kode}</small></td>
                <td>${p.ukuran}</td>
                <td>${p.bahan || '-'}</td>
                <td class="fw-bold text-success">Rp ${Number(p.harga).toLocaleString('id-ID')}</td>
                <td>${p.stok} Pcs</td>
                <td>
                    <button class="btn btn-sm btn-outline-primary me-1" onclick="bukaModalAdminProduk('${cat.key}', ${p.id})"><i class="fas fa-edit"></i></button>
                    <button class="btn btn-sm btn-outline-danger" onclick="hapusAdminProduk('${cat.key}', ${p.id})"><i class="fas fa-trash"></i></button>
                </td>
            </tr>`).join('');

        wadah.innerHTML += `
            <div class="card stat-card mb-4">
                <div class="card-header bg-white py-3 d-flex justify-content-between align-items-center">
                    <h6 class="fw-bold text-${cat.color} mb-0">Tabel ${i+1}: Kategori ${cat.label} (${items.length} Produk)</h6>
                    <button class="btn btn-${cat.color} btn-sm" onclick="bukaModalAdminProduk('${cat.key}')"><i class="fas fa-plus me-1"></i> Tambah ${cat.label}</button>
                </div>
                <div class="card-body table-responsive">
                    <table class="table table-sm table-hover align-middle">
                        <thead class="table-light"><tr><th>No</th><th>Kode & Nama</th><th>Ukuran</th><th>Bahan/Warna</th><th>Harga</th><th>Stok</th><th>Aksi</th></tr></thead>
                        <tbody>${rows}</tbody>
                    </table>
                </div>
            </div>`;
    });
}

function bukaModalAdminProduk(kat, id = null) {
    admEditCtx = { kategori: kat, id };
    const p = id ? storeDB[kat].find(x => x.id === id) : { kode: kat.toUpperCase().slice(0,3) + '-' + Math.floor(100+Math.random()*899), nama: '', gambar: '', ukuran: 'L', bahan: '', harga: '', stok: 10 };
    document.getElementById('admModalTitle').innerText = `${id ? 'Edit / Ganti' : 'Tambah'} Produk (${kat.toUpperCase()})`;
    document.getElementById('admModalBody').innerHTML = `
        <div class="mb-2"><label class="form-label small fw-bold">Kode Produk</label><input type="text" id="aKode" class="form-control" value="${p.kode}" required></div>
        <div class="mb-2"><label class="form-label small fw-bold">Nama Pakaian</label><input type="text" id="aNama" class="form-control" value="${p.nama}" required></div>
        <div class="mb-2"><label class="form-label small fw-bold">Nama File / URL Gambar</label><input type="text" id="aGambar" class="form-control" value="${p.gambar || ''}" placeholder="contoh: kemeja_1.jpg"></div>
        <div class="mb-2"><label class="form-label small fw-bold">Bahan & Warna</label><input type="text" id="aBahan" class="form-control" value="${p.bahan || ''}" required></div>
        <div class="row g-2">
            <div class="col-4"><label class="form-label small fw-bold">Ukuran</label><input type="text" id="aUkuran" class="form-control" value="${p.ukuran}" required></div>
            <div class="col-4"><label class="form-label small fw-bold">Harga (Rp)</label><input type="number" id="aHarga" class="form-control" value="${p.harga}" required></div>
            <div class="col-4"><label class="form-label small fw-bold">Stok</label><input type="number" id="aStok" class="form-control" value="${p.stok}" required></div>
        </div>`;
    new bootstrap.Modal(document.getElementById('modalAdminCrud')).show();
}

function simpanAdminProduk(e) {
    e.preventDefault();
    const { kategori, id } = admEditCtx;
    const catCfg = KATEGORI_LIST.find(c => c.key === kategori);
    const obj = {
        id: id || Date.now(),
        kode: document.getElementById('aKode').value,
        nama: document.getElementById('aNama').value,
        gambar: document.getElementById('aGambar').value.trim(),
        bahan: document.getElementById('aBahan').value,
        ukuran: document.getElementById('aUkuran').value,
        harga: Number(document.getElementById('aHarga').value),
        stok: Number(document.getElementById('aStok').value),
        icon: catCfg.icon,
        terjual: 10,
        rating: 4.9
    };
    if (id) storeDB[kategori] = storeDB[kategori].map(x => x.id === id ? { ...x, ...obj } : x);
    else storeDB[kategori].push(obj);

    bootstrap.Modal.getInstance(document.getElementById('modalAdminCrud')).hide();
    saveDB();
    render8TabelAdmin();
}

function hapusAdminProduk(kat, id) {
    if (confirm('Hapus produk pakaian ini dari tabel?')) {
        storeDB[kat] = storeDB[kat].filter(x => x.id !== id);
        saveDB();
        render8TabelAdmin();
    }
}

function renderTabelAdminTransaksi() {
    const tbody = document.querySelector('#tabelAdminTransaksi tbody');
    tbody.innerHTML = storeDB.transaksi.map((t, idx) => `
        <tr>
            <td>${idx + 1}</td>
            <td><b>${t.noFaktur}</b><br><small class="text-muted">${t.tanggal}</small></td>
            <td><b>${t.pelanggan}</b><br><small class="text-muted">${t.alamat || '-'}</small></td>
            <td>${t.produk} <span class="badge bg-secondary">${t.kategori}</span> (${t.qty}x)</td>
            <td><span class="badge bg-info text-dark">${t.metodeBayar}</span></td>
            <td class="fw-bold text-success">Rp ${Number(t.total).toLocaleString('id-ID')}</td>
            <td><button class="btn btn-sm btn-outline-danger" onclick="hapusTrxAdmin(${t.id})"><i class="fas fa-trash"></i></button></td>
        </tr>`).join('');
}

function hapusTrxAdmin(id) {
    if (confirm('Hapus riwayat transaksi ini?')) {
        storeDB.transaksi = storeDB.transaksi.filter(t => t.id !== id);
        saveDB();
        renderTabelAdminTransaksi();
    }
}

function syncKopPDF() {
    const toko = document.getElementById('inpToko').value;
    document.getElementById('pdfNamaToko').innerText = toko;
    document.getElementById('pdfSubToko').innerText = toko;
    document.getElementById('pdfKotaTgl').innerText = document.getElementById('inpKota').value;
    document.getElementById('pdfManajerNama').innerText = document.getElementById('inpManajer').value;
    document.getElementById('pdfManajerNip').innerText = document.getElementById('inpNip').value;
}

function renderLaporanPDF() {
    let grand = 0;
    document.getElementById('tbodyLaporanPDF').innerHTML = storeDB.transaksi.map((t, idx) => {
        grand += Number(t.total);
        return `
            <tr>
                <td class="text-center">${idx + 1}</td>
                <td>${t.noFaktur}</td>
                <td>${t.tanggal}</td>
                <td>${t.pelanggan}</td>
                <td>${t.produk} (${t.kategori})</td>
                <td class="text-center">${t.qty}</td>
                <td>${t.metodeBayar}</td>
                <td class="text-end">Rp ${Number(t.total).toLocaleString('id-ID')}</td>
            </tr>`;
    }).join('');
    document.getElementById('pdfGrandTotal').innerText = 'Rp ' + grand.toLocaleString('id-ID');
}

function cetakPDFResmi() {
    html2pdf().set({
        margin: 10,
        filename: 'Laporan_Penjualan_NusantaraShop.pdf',
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: { scale: 2 },
        jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
    }).from(document.getElementById('dokumenLaporanPDF')).save();
}

function renderSemua() {
    renderKatalogShopee();
    updateUIKeranjang();
}

document.addEventListener('DOMContentLoaded', renderSemua);
