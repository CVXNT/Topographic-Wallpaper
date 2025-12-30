import * as ChriscoursesPerlinNoise from "https://esm.sh/@chriscourses/perlin-noise";
//Editable values
let showFPS = false;
let MAX_FPS = 60; // 0 = uncapped
let thresholdIncrement = 5; //cells range from 0-100, draw line for every step of this increment
let thickLineThresholdMultiple = 3; //every x steps draw a thicker line
let res = 10; //divide canvas width/height by this, lower number means more cells to calculate/draw lines for
let baseZOffset = 0.0002; //how quickly the noise should move
let lineColor = "#661111ff";
// mouse controls
const incrementValue = 0.005; // OG:0.0025
const radius = 30; // OG:5 size of the circle
//----
let canvas;
let ctx;
let fpsCount = document.getElementById("fps-count");
let frameValues = [];
let inputValues = [];
let currentThreshold = 0;
let cols = 0;
let rows = 0;
let zOffset = 0;
let zBoostValues = [];
let noiseMin = 100;
let noiseMax = 0;
let mousePos = { x: -99, y: -99 }; //intialize offscreen
let mouseDown = true; //WIP
setupCanvas();
animate();
function setupCanvas() {
    let canvasElement = document.getElementById("res-canvas");
    let canvasCtx = canvasElement.getContext("2d");
    if (!canvasCtx) {
        return;
    }
    else {
        canvas = canvasElement;
        ctx = canvasCtx;
    }
    canvasSize();
    window.addEventListener("resize", () => {
        canvasSize();
    });
    canvas.addEventListener("mousemove", (e) => {
        mousePos = { x: e.offsetX, y: e.offsetY };
    });
}
function canvasSize() {
    var _a;
    const rect = ((_a = canvas.parentElement) === null || _a === void 0 ? void 0 : _a.getBoundingClientRect()) ||
        canvas.getBoundingClientRect();
    canvas.width = rect.width * window.devicePixelRatio;
    canvas.height = rect.height * window.devicePixelRatio;
    ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
    canvas.style.width = rect.width + "px";
    canvas.style.height = rect.height + "px";
    cols = Math.floor(canvas.width / res) + 1;
    rows = Math.floor(canvas.height / res) + 1;
    //initilize zBoostValues
    for (let y = 0; y < rows; y++) {
        zBoostValues[y] = [];
        for (let x = 0; x <= cols; x++) {
            zBoostValues[y][x] = 0;
        }
    }
}
function animate() {
    const startTime = performance.now();
    setTimeout(() => {
        const endTime = performance.now();
        const frameDuration = endTime - startTime;
        frameValues.push(Math.round(1000 / frameDuration));
        if (frameValues.length > 60 && showFPS) {
            fpsCount.innerText = Math.round(frameValues.reduce((a, b) => a + b) / frameValues.length);
            frameValues = [];
        }
        requestAnimationFrame(() => animate());
    }, 1000 / MAX_FPS);
    if (mouseDown) {
        mouseOffset();
    }
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    zOffset += baseZOffset;
    generateNoise();
    const roundedNoiseMin = Math.floor(noiseMin / thresholdIncrement) * thresholdIncrement;
    const roundedNoiseMax = Math.ceil(noiseMax / thresholdIncrement) * thresholdIncrement;
    for (let threshold = roundedNoiseMin; threshold < roundedNoiseMax; threshold += thresholdIncrement) {
        currentThreshold = threshold;
        renderAtThreshold();
    }
    noiseMin = 100;
    noiseMax = 0;
}
function mouseOffset() {
    var _a;
    //find the input value at the mouse location
    let x = Math.floor(mousePos.x / res);
    let y = Math.floor(mousePos.y / res);
    if (inputValues[y] === undefined || inputValues[y][x] === undefined)
        return;
    for (let i = -radius; i <= radius; i++) {
        for (let j = -radius; j <= radius; j++) {
            // Calculate the distance from the center (x, y) to the current cell
            const distanceSquared = i * i + j * j;
            const radiusSquared = radius * radius;
            // Check if the current cell is within the circle and not undefined
            if (distanceSquared <= radiusSquared &&
                ((_a = zBoostValues[y + i]) === null || _a === void 0 ? void 0 : _a[x + j]) !== undefined) {
                //set value, larger increment closer to the center of the circle
                zBoostValues[y + i][x + j] +=
                    incrementValue * (1 - distanceSquared / radiusSquared);
            }
        }
    }
}
function generateNoise() {
    var _a, _b;
    for (let y = 0; y < rows; y++) {
        inputValues[y] = [];
        for (let x = 0; x <= cols; x++) {
            inputValues[y][x] =
                ChriscoursesPerlinNoise.noise(x * 0.02, y * 0.02, zOffset + ((_a = zBoostValues[y]) === null || _a === void 0 ? void 0 : _a[x])) * 100;
            if (inputValues[y][x] < noiseMin)
                noiseMin = inputValues[y][x];
            if (inputValues[y][x] > noiseMax)
                noiseMax = inputValues[y][x];
            if (((_b = zBoostValues[y]) === null || _b === void 0 ? void 0 : _b[x]) > 0) {
                zBoostValues[y][x] *= 0.99;
            }
        }
    }
}
function renderAtThreshold() {
    ctx.beginPath();
    ctx.strokeStyle = lineColor;
    ctx.lineWidth =
        currentThreshold % (thresholdIncrement * thickLineThresholdMultiple) === 0
            ? 2
            : 1;
    for (let y = 0; y < inputValues.length - 1; y++) {
        for (let x = 0; x < inputValues[y].length - 1; x++) {
            //check if every value in the square is above or below the threshold
            if (inputValues[y][x] > currentThreshold &&
                inputValues[y][x + 1] > currentThreshold &&
                inputValues[y + 1][x + 1] > currentThreshold &&
                inputValues[y + 1][x] > currentThreshold)
                continue;
            if (inputValues[y][x] < currentThreshold &&
                inputValues[y][x + 1] < currentThreshold &&
                inputValues[y + 1][x + 1] < currentThreshold &&
                inputValues[y + 1][x] < currentThreshold)
                continue;
            let gridValue = binaryToType(inputValues[y][x] > currentThreshold ? 1 : 0, inputValues[y][x + 1] > currentThreshold ? 1 : 0, inputValues[y + 1][x + 1] > currentThreshold ? 1 : 0, inputValues[y + 1][x] > currentThreshold ? 1 : 0);
            placeLines(gridValue, x, y);
        }
    }
    ctx.stroke();
}
function placeLines(gridValue, x, y) {
    let nw = inputValues[y][x];
    let ne = inputValues[y][x + 1];
    let se = inputValues[y + 1][x + 1];
    let sw = inputValues[y + 1][x];
    let a, b, c, d;
    switch (gridValue) {
        case 1:
        case 14:
            c = [x * res + res * linInterpolate(sw, se), y * res + res];
            d = [x * res, y * res + res * linInterpolate(nw, sw)];
            line(d, c);
            break;
        case 2:
        case 13:
            b = [x * res + res, y * res + res * linInterpolate(ne, se)];
            c = [x * res + res * linInterpolate(sw, se), y * res + res];
            line(b, c);
            break;
        case 3:
        case 12:
            b = [x * res + res, y * res + res * linInterpolate(ne, se)];
            d = [x * res, y * res + res * linInterpolate(nw, sw)];
            line(d, b);
            break;
        case 11:
        case 4:
            a = [x * res + res * linInterpolate(nw, ne), y * res];
            b = [x * res + res, y * res + res * linInterpolate(ne, se)];
            line(a, b);
            break;
        case 5:
            a = [x * res + res * linInterpolate(nw, ne), y * res];
            b = [x * res + res, y * res + res * linInterpolate(ne, se)];
            c = [x * res + res * linInterpolate(sw, se), y * res + res];
            d = [x * res, y * res + res * linInterpolate(nw, sw)];
            line(d, a);
            line(c, b);
            break;
        case 6:
        case 9:
            a = [x * res + res * linInterpolate(nw, ne), y * res];
            c = [x * res + res * linInterpolate(sw, se), y * res + res];
            line(c, a);
            break;
        case 7:
        case 8:
            a = [x * res + res * linInterpolate(nw, ne), y * res];
            d = [x * res, y * res + res * linInterpolate(nw, sw)];
            line(d, a);
            break;
        case 10:
            a = [x * res + res * linInterpolate(nw, ne), y * res];
            b = [x * res + res, y * res + res * linInterpolate(ne, se)];
            c = [x * res + res * linInterpolate(sw, se), y * res + res];
            d = [x * res, y * res + res * linInterpolate(nw, sw)];
            line(a, b);
            line(c, d);
            break;
        default:
            break;
    }
}
function line(from, to) {
    ctx.moveTo(from[0], from[1]);
    ctx.lineTo(to[0], to[1]);
}
function linInterpolate(x0, x1, y0 = 0, y1 = 1) {
    if (x0 === x1) {
        return 0;
    }
    return y0 + ((y1 - y0) * (currentThreshold - x0)) / (x1 - x0);
}
function binaryToType(nw, ne, se, sw) {
    let a = [nw, ne, se, sw];
    return a.reduce((res, x) => (res << 1) | x);
}

// ------------------ Date/Time overlay (centered, Russian) ------------------
// Updates the three lines: time, weekday, date every second in Russian
const timeEl = document.getElementById("time-line");
const weekdayEl = document.getElementById("weekday-line");
const dateEl = document.getElementById("date-line");
const LOCALE = "ru-RU";

function pad(n) {
    return n.toString().padStart(2, "0");
}

function capitalize(s) {
    if (!s)
        return s;
    return s.charAt(0).toUpperCase() + s.slice(1);
}

function updateDateTime() {
    if (!timeEl || !weekdayEl || !dateEl)
        return;
    const now = new Date();
    // Use localized time string (HH:MM:SS) according to Russian locale
    // toLocaleTimeString handles leading zeros and 24h format for 'ru-RU'
    timeEl.textContent = now.toLocaleTimeString(LOCALE, { hour: "2-digit", minute: "2-digit", second: "2-digit" });
    // Weekday in Russian, capitalize first letter
    const weekday = now.toLocaleDateString(LOCALE, { weekday: "long" });
    weekdayEl.textContent = capitalize(weekday);
    // Full date in Russian (e.g. "31 декабря 2025 г.") — keep localized format
    const fullDate = now.toLocaleDateString(LOCALE, { year: "numeric", month: "numeric", day: "numeric" });
    // Capitalize the first character of the full date for nicer display
    dateEl.textContent = capitalize(fullDate);
}

// Start updater
updateDateTime();
setInterval(updateDateTime, 1000);

// ------------------ Wallpaper Engine properties listener ------------------
// This will be called by Wallpaper Engine when the user changes properties in the editor.
function safeValue(prop) {
    if (prop === undefined || prop === null)
        return undefined;
    // property objects sometimes come wrapped as { value: ... }
    if (typeof prop === "object" && prop.hasOwnProperty("value"))
        return prop.value;
    return prop;
}

function parseColorProp(prop) {
    const v = safeValue(prop);
    if (!v)
        return null;
    if (typeof v === "string") {
        // expect "R G B" or "R G B A"
        const parts = v.trim().split(/\s+/).map(Number);
        return `rgb(${parts[0] || 0}, ${parts[1] || 0}, ${parts[2] || 0})`;
    }
    if (typeof v === "object") {
        // object like { r:255, g:255, b:255 }
        return `rgb(${v.r || 0}, ${v.g || 0}, ${v.b || 0})`;
    }
    return null;
}

// base sizes in rem as defined in CSS
const BASE_TIME_REM = 3;
const BASE_WEEKDAY_REM = 1.5;
const BASE_DATE_REM = 1.1;

const dtContainer = document.querySelector('.datetime-container');

window.wallpaperPropertyListener = window.wallpaperPropertyListener || {};
window.wallpaperPropertyListener.applyUserProperties = function (properties) {
    try {
        // Debug: log incoming properties so we can see what WE sends
        console.log('applyUserProperties received:', properties);
        // show/hide
        const show = safeValue(properties?.show_datetime);
        if (show !== undefined && dtContainer) {
            dtContainer.style.display = show ? 'inline-block' : 'none';
        }

        // color
        const color = parseColorProp(properties?.datetime_color);
        if (color && timeEl && weekdayEl && dateEl) {
            timeEl.style.color = color;
            weekdayEl.style.color = color;
            dateEl.style.color = color;
        }

        // position
        const pos = safeValue(properties?.datetime_position);
        if (pos && dtContainer) {
            // reset offsets
            dtContainer.style.left = '';
            dtContainer.style.top = '';
            dtContainer.style.right = '';
            dtContainer.style.bottom = '';
            dtContainer.style.transform = '';
            switch (pos) {
                case 'center':
                    dtContainer.style.left = '50%';
                    dtContainer.style.top = '50%';
                    dtContainer.style.transform = 'translate(-50%, -50%)';
                    break;
                case 'top-left':
                    dtContainer.style.left = '1rem';
                    dtContainer.style.top = '1rem';
                    dtContainer.style.transform = 'none';
                    break;
                case 'top-right':
                    dtContainer.style.right = '1rem';
                    dtContainer.style.top = '1rem';
                    dtContainer.style.transform = 'none';
                    break;
                case 'bottom-center':
                    dtContainer.style.left = '50%';
                    dtContainer.style.bottom = '1rem';
                    dtContainer.style.transform = 'translateX(-50%)';
                    break;
                default:
                    break;
            }
        }

        // scale (percent)
        const scaleVal = safeValue(properties?.datetime_scale);
        if (scaleVal !== undefined && timeEl && weekdayEl && dateEl) {
            const scale = Number(scaleVal) / 100 || 1;
            timeEl.style.fontSize = (BASE_TIME_REM * scale) + 'rem';
            weekdayEl.style.fontSize = (BASE_WEEKDAY_REM * scale) + 'rem';
            dateEl.style.fontSize = (BASE_DATE_REM * scale) + 'rem';
        }
    }
    catch (e) {
        // avoid breaking the wallpaper if something unexpected arrives
        console.error('applyUserProperties error', e);
    }
};

// For the regular browser preview (not Wallpaper Engine), try to read inline defaults from project.json
// so changes are visible during local testing. Wallpaper Engine will call applyUserProperties itself.
fetch('./project.json').then(r => r.json()).then(cfg => {
    const props = cfg?.general?.properties || {};
    // map our defaults to a fake 'properties' object structure
    const fake = {};
    for (const k of Object.keys(props)) {
        fake[k] = { value: props[k].value };
    }
    window.wallpaperPropertyListener.applyUserProperties(fake);
}).catch(() => { /* ignore if not available */ });