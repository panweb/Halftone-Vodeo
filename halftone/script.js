/**
 * Halftone Filter Web App
 */

// Configuration
const CONFIG = {
    width: 1280,
    height: 720,
    gridSize: 10,
    dotColor: '#000000',
    bgColor: '#ffffff',
    threshold: 1,
    minDotSize: 1,
    maxDotSize: 8
};

// DOM Elements
const video = document.getElementById('webcam');
const canvas = document.getElementById('output');
const ctx = canvas.getContext('2d', { willReadFrequently: true });

// Inputs
const inputThreshold = document.getElementById('threshold');
const inputMinDot = document.getElementById('min-dot');
const inputMaxDot = document.getElementById('max-dot');
const inputStep = document.getElementById('step');

// Value Displays
const valThreshold = document.getElementById('val-threshold');
const valMinDot = document.getElementById('val-min-dot');
const valMaxDot = document.getElementById('val-max-dot');
const valStep = document.getElementById('val-step');

// State
let animationId = null;

// Offscreen canvas for pixel reading
const offScreenCanvas = document.createElement('canvas');
offScreenCanvas.width = CONFIG.width;
offScreenCanvas.height = CONFIG.height;
const offScreenCtx = offScreenCanvas.getContext('2d', { willReadFrequently: true });

// Initialize
async function init() {
    try {
        canvas.width = CONFIG.width;
        canvas.height = CONFIG.height;

        const stream = await navigator.mediaDevices.getUserMedia({
            video: {
                width: { ideal: CONFIG.width },
                height: { ideal: CONFIG.height },
                facingMode: 'user'
            }
        });

        video.srcObject = stream;

        video.onloadedmetadata = () => {
            video.play();
            startProcessing();
        };

        // Attach Event Listeners
        setupControls();

    } catch (err) {
        console.error("Error accessing webcam:", err);
        alert("Could not access camera. Please allow permissions and reload.");
    }
}

function setupControls() {
    // Helper to update config and display
    const update = () => {
        CONFIG.threshold = parseFloat(inputThreshold.value);
        CONFIG.minDotSize = parseFloat(inputMinDot.value);
        CONFIG.maxDotSize = parseFloat(inputMaxDot.value);
        CONFIG.gridSize = parseInt(inputStep.value, 10);

        valThreshold.textContent = CONFIG.threshold;
        valMinDot.textContent = CONFIG.minDotSize;
        valMaxDot.textContent = CONFIG.maxDotSize;
        valStep.textContent = CONFIG.gridSize;
    };

    inputThreshold.addEventListener('input', update);
    inputMinDot.addEventListener('input', update);
    inputMaxDot.addEventListener('input', update);
    inputStep.addEventListener('input', update);

    // Initial run
    update();
}

function startProcessing() {
    if (animationId) cancelAnimationFrame(animationId);
    renderFrame();
}

function renderFrame() {
    processHalftone();
    animationId = requestAnimationFrame(renderFrame);
}

function processHalftone() {
    // 1. Draw video to offscreen canvas
    offScreenCtx.drawImage(video, 0, 0, CONFIG.width, CONFIG.height);

    // 2. Get pixel data
    const frameData = offScreenCtx.getImageData(0, 0, CONFIG.width, CONFIG.height);
    const data = frameData.data;

    // 3. Clear output
    ctx.fillStyle = CONFIG.bgColor;
    ctx.fillRect(0, 0, CONFIG.width, CONFIG.height);

    ctx.fillStyle = CONFIG.dotColor;

    // 4. Loop grid
    // Optimization: Pre-calculate constants
    const halfGrid = Math.floor(CONFIG.gridSize / 2);

    for (let y = 0; y < CONFIG.height; y += CONFIG.gridSize) {
        const sampleY = Math.min(y + halfGrid, CONFIG.height - 1);
        const rowOffset = sampleY * CONFIG.width;

        for (let x = 0; x < CONFIG.width; x += CONFIG.gridSize) {
            const sampleX = Math.min(x + halfGrid, CONFIG.width - 1);

            const i = (rowOffset + sampleX) * 4;

            const r = data[i];
            const g = data[i + 1];
            const b = data[i + 2];

            // Grayscale
            let gray = (0.299 * r + 0.587 * g + 0.114 * b) / 255;

            // Apply Threshold (Contrast/Curve)
            // Let's use: effectiveGray = gray / threshold; 
            if (CONFIG.threshold > 0) {
                gray = gray / CONFIG.threshold;
            }

            // Clamp and Invert for Radius (Dark = Big)
            // 0 (Black) -> 1 (Max Radius)
            // 1 (White) -> 0 (Min Radius)
            const inverse = 1 - Math.min(Math.max(gray, 0), 1);

            // Map inv (0-1) to (minDotSize - maxDotSize)
            const radius = CONFIG.minDotSize + (inverse * (CONFIG.maxDotSize - CONFIG.minDotSize));

            if (radius > 0.5) {
                ctx.beginPath();
                const cx = x + halfGrid;
                const cy = y + halfGrid;

                // Draw circle
                // Optimization: Math.PI * 2 is constant
                ctx.arc(cx, cy, radius, 0, 6.28318);
                ctx.fill();
            }
        }
    }
}

// Start
init();
