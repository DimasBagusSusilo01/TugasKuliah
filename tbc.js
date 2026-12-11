
/* =========================================
   1. PENGATURAN AWAL
========================================= */

// Menyimpan seluruh data dari dataset.json
let dataTBC = [];

// Menyimpan objek grafik Chart.js
let charts = {};

// Mengambil elemen HTML
const filterTahun = document.getElementById("filter-tahun");
const filterWilayah = document.getElementById("filter-wilayah");
const filterIndikator = document.getElementById("filter-indikator");
const resetFilter = document.getElementById("reset-filter");
const searchData = document.getElementById("search-data");
const tableBody = document.getElementById("table-body");


/* =========================================
   2. FORMAT ANGKA
========================================= */

// Mengubah angka menjadi format Indonesia
function formatAngka(nilai) {
    return Number(nilai).toLocaleString("id-ID", {
        maximumFractionDigits: 2
    });
}


/* =========================================
   3. MEMBACA DATA JSON
========================================= */

async function loadData() {
    try {
        const response = await fetch("dataset_tbc.json");

        if (!response.ok) {
            throw new Error("File dataset_tbc.json tidak ditemukan.");
        }

        dataTBC = await response.json();

        if (!Array.isArray(dataTBC) || dataTBC.length === 0) {
            throw new Error("Dataset kosong atau formatnya tidak sesuai.");
        }

        // Mengisi pilihan kabupaten/kota
        loadWilayah();

        // Menampilkan seluruh komponen dashboard
        updateDashboard();

    } catch (error) {
        console.error("Gagal memuat data:", error);

        tableBody.innerHTML = `
            <tr>
                <td colspan="7">
                    Gagal memuat data. Pastikan dataset.json berada
                    dalam folder yang sama dan jalankan melalui Live Server.
                </td>
            </tr>
        `;
    }
}


/* =========================================
   4. MENGISI FILTER WILAYAH
========================================= */

function loadWilayah() {
    const wilayah = [
        ...new Set(dataTBC.map(item => item.kabupaten_kota))
    ].sort((a, b) => a.localeCompare(b, "id"));

    wilayah.forEach(nama => {
        const option = document.createElement("option");

        option.value = nama;
        option.textContent = nama;

        filterWilayah.appendChild(option);
    });
}


/* =========================================
   5. MENGAMBIL DATA SESUAI FILTER
========================================= */

function getFilteredData() {
    const tahun = filterTahun.value;
    const wilayah = filterWilayah.value;

    return dataTBC.filter(item => {
        const cocokTahun =
            tahun === "semua" ||
            String(item.tahun_data) === tahun;

        const cocokWilayah =
            wilayah === "semua" ||
            item.kabupaten_kota === wilayah;

        return cocokTahun && cocokWilayah;
    });
}


/* =========================================
   6. MENGHITUNG RATA-RATA
========================================= */

function hitungRataRata(data, indikator) {
    if (data.length === 0) return 0;

    const total = data.reduce((jumlah, item) => {
        return jumlah + Number(item[indikator] || 0);
    }, 0);

    return total / data.length;
}


/* =========================================
   7. MEMPERBARUI KPI CARDS
========================================= */

function updateKPI(data) {
    const indikator = ["IR", "CNR", "CFR", "SR"];

    indikator.forEach(kode => {
        const elemen = document.getElementById(
            `kpi-${kode.toLowerCase()}`
        );

        const nilai = hitungRataRata(data, kode);

        elemen.textContent = data.length
            ? formatAngka(nilai)
            : "-";
    });

    // Memperjelas bahwa angka merupakan rata-rata nilai data
    document.querySelector(".kpi-blue p").textContent =
        "Rata-rata nilai IR";

    document.querySelector(".kpi-purple p").textContent =
        "Rata-rata nilai CNR";

    document.querySelector(".kpi-orange p").textContent =
        "Rata-rata nilai CFR";

    document.querySelector(".kpi-green p").textContent =
        "Rata-rata nilai SR";
}


/* =========================================
   8. MENGHITUNG DATA PER TAHUN
========================================= */

function getYearlyAverage(data, indikator) {
    const tahun = [...new Set(
        data.map(item => item.tahun_data)
    )].sort((a, b) => a - b);

    return {
        labels: tahun,
        values: tahun.map(t => {
            const dataTahun = data.filter(
                item => item.tahun_data === t
            );

            return hitungRataRata(dataTahun, indikator);
        })
    };
}


/* =========================================
   9. MEMBUAT GRAFIK TREN
========================================= */

function createTrendChart(canvasId, indikator, warna) {
    const canvas = document.getElementById(canvasId);

    const yearlyData = getYearlyAverage(
        getFilteredData(),
        indikator
    );

    if (charts[canvasId]) {
        charts[canvasId].destroy();
    }

    charts[canvasId] = new Chart(canvas, {
        type: "line",

        data: {
            labels: yearlyData.labels,

            datasets: [{
                label: `Rata-rata ${indikator}`,
                data: yearlyData.values,

                borderColor: warna,
                backgroundColor: warna + "20",

                borderWidth: 3,
                fill: true,
                tension: 0.4,

                pointRadius: 5,
                pointHoverRadius: 8,
                pointBackgroundColor: warna,
                pointBorderColor: "#ffffff",
                pointBorderWidth: 2
            }]
        },

        options: {
            responsive: true,
            maintainAspectRatio: false,

            interaction: {
                intersect: false,
                mode: "index"
            },

            plugins: {
                legend: {
                    display: false
                },

                tooltip: {
                    backgroundColor: "#172554",
                    padding: 12,

                    callbacks: {
                        label: function(context) {
                            return " Nilai: " +
                                formatAngka(context.raw);
                        }
                    }
                }
            },

            scales: {
                x: {
                    grid: {
                        display: false
                    },

                    ticks: {
                        color: "#64748b"
                    }
                },

                y: {
                    beginAtZero: true,

                    grid: {
                        color: "#edf1f7"
                    },

                    ticks: {
                        color: "#64748b",

                        callback: function(value) {
                            return formatAngka(value);
                        }
                    }
                }
            }
        }
    });
}


/* =========================================
   10. MEMPERBARUI SEMUA GRAFIK TREN
========================================= */

function updateTrendCharts() {
    createTrendChart("chart-ir", "IR", "#3b82f6");

    createTrendChart("chart-cnr", "CNR", "#8b5cf6");

    createTrendChart("chart-cfr", "CFR", "#f59e0b");

    createTrendChart("chart-sr", "SR", "#10b981");
}


/* =========================================
   11. GRAFIK PERBANDINGAN WILAYAH
========================================= */

function updateRankingChart() {
    const indikator = filterIndikator.value;
    const data = getFilteredData();

    // Mengelompokkan data berdasarkan wilayah
    const kelompok = {};

    data.forEach(item => {
        const nama = item.kabupaten_kota;

        if (!kelompok[nama]) {
            kelompok[nama] = [];
        }

        kelompok[nama].push(Number(item[indikator]));
    });

    // Menghitung rata-rata setiap wilayah
    const ranking = Object.entries(kelompok).map(
        ([nama, nilai]) => ({
            nama,
            rataRata: nilai.reduce((a, b) => a + b, 0)
                / nilai.length
        })
    );

    // Mengurutkan dari nilai tertinggi
    ranking.sort((a, b) => b.rataRata - a.rataRata);

    // Mengambil 10 wilayah teratas
    const top10 = ranking.slice(0, 10);

    if (charts.ranking) {
        charts.ranking.destroy();
    }

    charts.ranking = new Chart(
        document.getElementById("chart-ranking"),
        {
            type: "bar",

            data: {
                labels: top10.map(item => item.nama),

                datasets: [{
                    label: `Rata-rata ${indikator}`,

                    data: top10.map(item => item.rataRata),

                    backgroundColor: [
                        "#2563eb",
                        "#3b82f6",
                        "#60a5fa",
                        "#8b5cf6",
                        "#a78bfa",
                        "#f59e0b",
                        "#fbbf24",
                        "#10b981",
                        "#34d399",
                        "#6ee7b7"
                    ],

                    borderRadius: 7,
                    borderSkipped: false,
                    barThickness: 19
                }]
            },

            options: {
                indexAxis: "y",
                responsive: true,
                maintainAspectRatio: false,

                plugins: {
                    legend: {
                        display: false
                    },

                    tooltip: {
                        backgroundColor: "#172554",
                        padding: 12,

                        callbacks: {
                            label: function(context) {
                                return " Nilai: " +
                                    formatAngka(context.raw);
                            }
                        }
                    }
                },

                scales: {
                    x: {
                        beginAtZero: true,

                        grid: {
                            color: "#edf1f7"
                        },

                        ticks: {
                            color: "#64748b",

                            callback: function(value) {
                                return formatAngka(value);
                            }
                        }
                    },

                    y: {
                        grid: {
                            display: false
                        },

                        ticks: {
                            color: "#475569",
                            font: {
                                size: 11
                            }
                        }
                    }
                }
            }
        }
    );
}


/* =========================================
   12. MEMBUAT INSIGHT OTOMATIS
========================================= */

function updateInsight() {
    const data = getFilteredData();
    const insightContent = document.getElementById(
        "insight-content"
    );

    insightContent.replaceChildren();

    if (data.length === 0) {
        const pesan = document.createElement("p");
        pesan.textContent = "Tidak ada data untuk filter yang dipilih.";
        insightContent.appendChild(pesan);
        return;
    }

    const hasil = ["IR", "CNR", "CFR", "SR"];

    const tahun = [...new Set(
        data.map(item => item.tahun_data)
    )].sort((a, b) => a - b);

    if (tahun.length < 2) {
        const pesan = document.createElement("p");

        pesan.textContent =
            "Pilih Semua Tahun untuk melihat perubahan indikator dari tahun ke tahun.";

        insightContent.appendChild(pesan);
        return;
    }

    hasil.forEach(kode => {
        const awal = data.filter(
            item => item.tahun_data === tahun[0]
        );

        const akhir = data.filter(
            item => item.tahun_data === tahun[tahun.length - 1]
        );

        const nilaiAwal = hitungRataRata(awal, kode);
        const nilaiAkhir = hitungRataRata(akhir, kode);

        let keterangan = "tetap";

        if (nilaiAkhir > nilaiAwal) {
            keterangan = "meningkat";
        } else if (nilaiAkhir < nilaiAwal) {
            keterangan = "menurun";
        }

        const paragraf = document.createElement("p");

        paragraf.textContent =
            `Rata-rata ${kode} ${keterangan} dari ` +
            `${formatAngka(nilaiAwal)} pada ${tahun[0]} menjadi ` +
            `${formatAngka(nilaiAkhir)} pada ${tahun[tahun.length - 1]}.`;

        insightContent.appendChild(paragraf);
    });

    const catatan = document.createElement("p");

    catatan.textContent =
        "Catatan: Nilai yang ditampilkan merupakan rata-rata sederhana dari data kabupaten/kota yang sedang dipilih.";

    insightContent.appendChild(catatan);
}


/* =========================================
   13. MENAMPILKAN TABEL DATA
========================================= */

function updateTable() {
    const data = getFilteredData();

    const kataKunci = searchData.value.toLowerCase();

    const hasilPencarian = data.filter(item =>
        item.kabupaten_kota.toLowerCase().includes(kataKunci)
    );

    tableBody.replaceChildren();

    if (hasilPencarian.length === 0) {
        const row = document.createElement("tr");
        const cell = document.createElement("td");

        cell.colSpan = 7;
        cell.textContent = "Data tidak ditemukan.";
        cell.style.textAlign = "center";

        row.appendChild(cell);
        tableBody.appendChild(row);

    } else {
        hasilPencarian.forEach((item, index) => {
            const row = document.createElement("tr");

            const values = [
                index + 1,
                item.tahun_data,
                item.kabupaten_kota,
                formatAngka(item.IR),
                formatAngka(item.CNR),
                formatAngka(item.CFR),
                formatAngka(item.SR)
            ];

            values.forEach(value => {
                const cell = document.createElement("td");

                cell.textContent = value;
                row.appendChild(cell);
            });

            tableBody.appendChild(row);
        });
    }

    document.getElementById("total-data").textContent =
        `${hasilPencarian.length} Data`;

    document.getElementById("table-info").textContent =
        `Menampilkan ${hasilPencarian.length} dari ${data.length} data`;
}


/* =========================================
   14. MEMPERBARUI SELURUH DASHBOARD
========================================= */

function updateDashboard() {
    const data = getFilteredData();

    updateKPI(data);
    updateTrendCharts();
    updateRankingChart();
    updateInsight();
    updateTable();
}


/* =========================================
   15. EVENT LISTENER FILTER
========================================= */

// Ketika tahun berubah
filterTahun.addEventListener("change", updateDashboard);

// Ketika kabupaten/kota berubah
filterWilayah.addEventListener("change", updateDashboard);

// Ketika indikator ranking berubah
filterIndikator.addEventListener(
    "change",
    updateRankingChart
);

// Ketika pengguna mencari wilayah di tabel
searchData.addEventListener("input", updateTable);

// Mengembalikan filter ke kondisi awal
resetFilter.addEventListener("click", () => {
    filterTahun.value = "semua";
    filterWilayah.value = "semua";
    filterIndikator.value = "IR";
    searchData.value = "";

    updateDashboard();
});


/* =========================================
   16. MENJALANKAN DASHBOARD
========================================= */

loadData();
