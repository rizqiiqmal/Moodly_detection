document.addEventListener('DOMContentLoaded', function() {
    // Cek apakah kita berada di halaman yang memiliki elemen 'currentDateIndicator' (Dashboard)
    const dateElement = document.getElementById('currentDateIndicator');

    if (dateElement) {
        // Kita ada di halaman Dashboard, jadi update tanggalnya
        const today = new Date(); // Dapetin tanggal dan waktu sekarang

        // Siapin nama-nama hari dan bulan dalam Bahasa Indonesia
        const dayNames = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
        const monthNames = [
            "Januari", "Februari", "Maret", "April", "Mei", "Juni", 
            "Juli", "Agustus", "September", "Oktober", "November", "Desember"
        ];

        // Ambil komponen tanggal
        const dayName = dayNames[today.getDay()]; // Nama hari (misal "Kamis")
        const date = today.getDate();             // Tanggal (misal 5)
        const monthName = monthNames[today.getMonth()]; // Nama bulan (misal "Juni")
        const year = today.getFullYear();         // Tahun (misal 2025)

        // Update teks di elemen HTML
        dateElement.textContent = `${dayName}, ${date} ${monthName} ${year}`;
    }

    // Kamu bisa tambahkan fungsi JavaScript lain untuk halaman Dashboard di sini nanti
    // console.log("script.js loaded"); 
    // Jika kamu mau cek apakah script ini jalan, bisa uncomment console.log di atas.
});