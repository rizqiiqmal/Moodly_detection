// Ambil elemen dari HTML
const video = document.getElementById('videoFeed');
const startButton = document.getElementById('startDetection');
const stopButton = document.getElementById('stopDetection');
const detectionStatus = document.getElementById('detectionStatus');
const moodResult = document.getElementById('moodResult');

let stream = null; // Variabel untuk menyimpan stream kamera
let detectionInterval = null; // Interval deteksi wajah

// Pastikan parent detection-area relative agar canvas absolute di atas video
const detectionArea = document.querySelector('.detection-area');
detectionArea.style.position = 'relative';

// Disable tombol deteksi sampai model siap
startButton.disabled = true;
detectionStatus.textContent = 'Memuat model face-api.js...';

// Helper: log status ke console dan UI
function logStatus(msg) {
    detectionStatus.textContent = msg;
    console.log(msg);
}

// Pastikan face-api.js sudah siap sebelum mulai
async function loadModelsAndInit() {
    logStatus('Memuat model face-api.js...');
    try {
        await faceapi.nets.tinyFaceDetector.loadFromUri('./models');
        await faceapi.nets.faceLandmark68Net.loadFromUri('./models');
        await faceapi.nets.faceExpressionNet.loadFromUri('./models');
        logStatus('Model siap. Silakan mulai deteksi.');
        startButton.disabled = false;
    } catch (e) {
        logStatus('Gagal memuat model. Cek folder models/ dan server lokal.');
        startButton.disabled = true;
        console.error('Gagal load model:', e);
    }
}

// Fungsi untuk menjalankan deteksi wajah
async function runDetection() {
    if (typeof window.faceapi === 'undefined') return;
    const canvas = ensureOverlayCanvas();
    if (!canvas || !video) return;
    faceapi.matchDimensions(canvas, video);
    // Deteksi semua wajah (bukan hanya satu)
    const detections = await faceapi.detectAllFaces(video, new faceapi.TinyFaceDetectorOptions())
        .withFaceLandmarks(true)
        .withFaceExpressions();
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (detections && detections.length > 0) {
        logStatus('Wajah terdeteksi. Mengekstrak ekspresi...');
        const resizedDetections = faceapi.resizeResults(detections, {
            width: video.width || video.videoWidth,
            height: video.height || video.videoHeight
        });
        faceapi.draw.drawDetections(canvas, resizedDetections);
        faceapi.draw.drawFaceLandmarks(canvas, resizedDetections);
        faceapi.draw.drawFaceExpressions(canvas, resizedDetections);
        // Ambil mood dominan dari wajah pertama
        const expressions = resizedDetections[0].expressions;
        console.log('Ekspresi terdeteksi:', expressions); // DEBUG
        let maxValue = 0;
        let finalMood = '-';
        for (const [key, value] of Object.entries(expressions)) {
            if (value > maxValue) {
                maxValue = value;
                finalMood = key;
            }
        }
        if (maxValue > 0.2) {
            moodResult.textContent = finalMood + ' (' + (maxValue*100).toFixed(1) + '%)';
            localStorage.setItem('latestMood', finalMood);
            logStatus('Mood terdeteksi: ' + finalMood);
        } else {
            moodResult.textContent = 'Ekspresi tidak jelas';
            logStatus('Ekspresi tidak jelas');
        }
    } else {
        moodResult.textContent = 'Wajah tidak terdeteksi';
        logStatus('Wajah tidak terdeteksi');
    }
}

// Fungsi untuk memulai kamera
async function startCamera() {
    if (typeof window.faceapi === 'undefined') {
        logStatus('face-api.js belum siap.');
        return;
    }
    try {
        if (stream) { // Jika stream sudah ada, hentikan dulu
            stream.getTracks().forEach(track => track.stop());
        }
        stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
        video.srcObject = stream;
        logStatus('Kamera aktif. Siap mendeteksi.');
        // Mulai deteksi wajah setiap 200ms
        if (detectionInterval) clearInterval(detectionInterval);
        detectionInterval = setInterval(() => {
            logStatus('Deteksi berjalan...');
            runDetection();
        }, 500);
    } catch (error) {
        logStatus('Gagal mengakses kamera. Pastikan izin diberikan.');
        alert('Tidak bisa mengakses kamera. Pastikan kamu memberikan izin akses kamera di browser.');
    }
}

// Fungsi untuk menghentikan kamera
function stopCamera() {
    if (stream) {
        stream.getTracks().forEach(track => track.stop());
        video.srcObject = null; // Hapus stream dari elemen video
        stream = null;
        detectionStatus.textContent = 'Kamera dinonaktifkan.';
        moodResult.textContent = '-'; // Reset hasil mood
        console.log("Kamera dihentikan");
    }
    // Hentikan interval deteksi
    if (detectionInterval) {
        clearInterval(detectionInterval);
        detectionInterval = null;
    }
    // Bersihkan canvas
    const canvas = document.getElementById('overlayCanvas');
    if (canvas) {
        const ctx = canvas.getContext('2d');
        ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
}

// Buat/resize canvas overlay setelah video siap
function ensureOverlayCanvas() {
    let canvas = document.getElementById('overlayCanvas');
    if (!canvas) {
        canvas = document.createElement('canvas');
        canvas.id = 'overlayCanvas';
        canvas.style.position = 'absolute';
        canvas.style.top = video.offsetTop + 'px';
        canvas.style.left = video.offsetLeft + 'px';
        canvas.style.pointerEvents = 'none';
        canvas.style.zIndex = 2;
        detectionArea.appendChild(canvas);
    }
    // Selalu update ukuran canvas sesuai video
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    canvas.style.width = video.clientWidth + 'px';
    canvas.style.height = video.clientHeight + 'px';
    return canvas;
}

// Helper: Tunggu sampai faceapi benar-benar tersedia
function waitForFaceApi(callback) {
    if (typeof window.faceapi !== 'undefined') {
        callback();
    } else {
        setTimeout(() => waitForFaceApi(callback), 100);
    }
}

// Jalankan setelah DOM siap dan face-api.js benar-benar termuat
window.addEventListener('DOMContentLoaded', () => {
    waitForFaceApi(async () => {
        await loadModelsAndInit();
        ensureOverlayCanvas();
        startButton.disabled = false;
    });
});

// Event listener untuk tombol
startButton.addEventListener('click', () => {
    logStatus('Tombol Mulai Deteksi diklik. Memulai kamera...');
    startCamera();
});

stopButton.addEventListener('click', () => {
    logStatus('Tombol Stop Deteksi diklik.');
    stopCamera();
});

// (Opsional) Hentikan kamera jika pengguna meninggalkan halaman
window.addEventListener('beforeunload', stopCamera);

console.log("detect.js loaded");