// Graph Calculator App
const canvas = document.getElementById('graphCanvas');
const ctx = canvas.getContext('2d');
const equationListEl = document.getElementById('equationList');
const axisRangesEl = document.getElementById('axisRanges');

// State
let equations = [];
let equationIdCounter = 0;
const colors = ['#2563eb', '#dc2626', '#16a34a', '#9333ea', '#ea580c', '#0891b2'];

// View state
let view = {
    xMin: -10,
    xMax: 10,
    yMin: -10,
    yMax: 10,
    offsetX: 0,
    offsetY: 0,
    scale: 1
};

const defaultView = { ...view };

// Canvas setup
function resizeCanvas() {
    canvas.width = canvas.offsetWidth;
    canvas.height = canvas.offsetHeight;
    drawGraph();
}

// Initialize
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

// Add equation
document.getElementById('addEquation').addEventListener('click', () => {
    const id = equationIdCounter++;
    const color = colors[equations.length % colors.length];
    equations.push({ id, equation: '', color, enabled: true });
    renderEquationList();
    drawGraph();
});

// Reset view
document.getElementById('resetView').addEventListener('click', () => {
    view = { ...defaultView };
    drawGraph();
});

// Render equation list
function renderEquationList() {
    equationListEl.innerHTML = '';
    equations.forEach((eq, index) => {
        const div = document.createElement('div');
        div.className = 'equation-item';
        div.innerHTML = `
            <div class="equation-header">
                <div class="color-indicator" style="background: ${eq.color}"></div>
                <span style="flex: 1; font-size: 12px; color: #6b7280;">Equation ${index + 1}</span>
                <button class="btn-remove" data-id="${eq.id}">Remove</button>
            </div>
            <input type="text" class="equation-input" placeholder="e.g., x^2, sin(x), 2*x + 1" 
                   value="${eq.equation}" data-id="${eq.id}">
        `;
        equationListEl.appendChild(div);
    });

    // Add event listeners
    document.querySelectorAll('.equation-input').forEach(input => {
        input.addEventListener('input', (e) => {
            const id = parseInt(e.target.dataset.id);
            const eq = equations.find(eq => eq.id === id);
            if (eq) {
                eq.equation = e.target.value;
                drawGraph();
            }
        });
    });

    document.querySelectorAll('.btn-remove').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const id = parseInt(e.target.dataset.id);
            equations = equations.filter(eq => eq.id !== id);
            renderEquationList();
            drawGraph();
        });
    });
}

// Convert canvas coordinates to graph coordinates
function canvasToGraph(canvasX, canvasY) {
    const x = view.xMin + (canvasX / canvas.width) * (view.xMax - view.xMin);
    const y = view.yMax - (canvasY / canvas.height) * (view.yMax - view.yMin);
    return { x, y };
}

// Convert graph coordinates to canvas coordinates
function graphToCanvas(x, y) {
    const canvasX = ((x - view.xMin) / (view.xMax - view.xMin)) * canvas.width;
    const canvasY = ((view.yMax - y) / (view.yMax - view.yMin)) * canvas.height;
    return { x: canvasX, y: canvasY };
}

// Draw grid and axes
function drawGrid() {
    ctx.strokeStyle = '#e5e7eb';
    ctx.lineWidth = 1;

    // Calculate grid spacing
    const xRange = view.xMax - view.xMin;
    const yRange = view.yMax - view.yMin;
    const gridSpacing = Math.pow(10, Math.floor(Math.log10(xRange / 10)));

    // Set up text style for labels
    ctx.font = '12px Arial';
    ctx.fillStyle = '#6b7280';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';

    // Vertical grid lines with X labels
    for (let x = Math.ceil(view.xMin / gridSpacing) * gridSpacing; x <= view.xMax; x += gridSpacing) {
        const pos = graphToCanvas(x, 0);
        ctx.strokeStyle = '#e5e7eb';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(pos.x, 0);
        ctx.lineTo(pos.x, canvas.height);
        ctx.stroke();

        // Draw X-axis labels
        if (x !== 0) {
            const yAxisPos = view.yMin <= 0 && view.yMax >= 0 ? graphToCanvas(0, 0).y : canvas.height - 10;
            ctx.fillText(x.toFixed(gridSpacing < 1 ? 1 : 0), pos.x, yAxisPos + 5);
        }
    }

    // Horizontal grid lines with Y labels
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    for (let y = Math.ceil(view.yMin / gridSpacing) * gridSpacing; y <= view.yMax; y += gridSpacing) {
        const pos = graphToCanvas(0, y);
        ctx.strokeStyle = '#e5e7eb';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, pos.y);
        ctx.lineTo(canvas.width, pos.y);
        ctx.stroke();

        // Draw Y-axis labels
        if (y !== 0) {
            const xAxisPos = view.xMin <= 0 && view.xMax >= 0 ? graphToCanvas(0, 0).x : 10;
            ctx.fillText(y.toFixed(gridSpacing < 1 ? 1 : 0), xAxisPos - 5, pos.y);
        }
    }

    // Draw axes
    ctx.strokeStyle = '#374151';
    ctx.lineWidth = 2;

    // X-axis
    if (view.yMin <= 0 && view.yMax >= 0) {
        const yPos = graphToCanvas(0, 0).y;
        ctx.beginPath();
        ctx.moveTo(0, yPos);
        ctx.lineTo(canvas.width, yPos);
        ctx.stroke();
    }

    // Y-axis
    if (view.xMin <= 0 && view.xMax >= 0) {
        const xPos = graphToCanvas(0, 0).x;
        ctx.beginPath();
        ctx.moveTo(xPos, 0);
        ctx.lineTo(xPos, canvas.height);
        ctx.stroke();
    }

    // Draw origin label (0,0)
    if (view.xMin <= 0 && view.xMax >= 0 && view.yMin <= 0 && view.yMax >= 0) {
        const origin = graphToCanvas(0, 0);
        ctx.fillStyle = '#374151';
        ctx.textAlign = 'right';
        ctx.textBaseline = 'top';
        ctx.fillText('0', origin.x - 5, origin.y + 5);
    }

    // Update axis ranges display
    axisRangesEl.innerHTML = `
        x: [${view.xMin.toFixed(2)}, ${view.xMax.toFixed(2)}]<br>
        y: [${view.yMin.toFixed(2)}, ${view.yMax.toFixed(2)}]
    `;
}

// Evaluate equation
function evaluateEquation(equation, xValue) {
    try {
        const scope = { x: xValue };
        return math.evaluate(equation, scope);
    } catch (e) {
        return null;
    }
}

// Draw equation
function drawEquation(equation, color) {
    if (!equation.trim()) return;

    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.beginPath();

    let started = false;
    const step = (view.xMax - view.xMin) / canvas.width;

    for (let x = view.xMin; x <= view.xMax; x += step) {
        const y = evaluateEquation(equation, x);

        if (y !== null && isFinite(y) && y >= view.yMin && y <= view.yMax) {
            const pos = graphToCanvas(x, y);
            if (!started) {
                ctx.moveTo(pos.x, pos.y);
                started = true;
            } else {
                ctx.lineTo(pos.x, pos.y);
            }
        } else {
            if (started) {
                ctx.stroke();
                ctx.beginPath();
                started = false;
            }
        }
    }

    if (started) {
        ctx.stroke();
    }
}

// Main draw function
function drawGraph() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawGrid();
    equations.forEach(eq => {
        if (eq.enabled && eq.equation) {
            drawEquation(eq.equation, eq.color);
        }
    });
}

// Pan and zoom controls
let isDragging = false;
let lastMouseX = 0;
let lastMouseY = 0;

canvas.addEventListener('mousedown', (e) => {
    isDragging = true;
    lastMouseX = e.clientX;
    lastMouseY = e.clientY;
});

canvas.addEventListener('mousemove', (e) => {
    if (!isDragging) return;

    const dx = e.clientX - lastMouseX;
    const dy = e.clientY - lastMouseY;

    const xRange = view.xMax - view.xMin;
    const yRange = view.yMax - view.yMin;

    const xShift = -(dx / canvas.width) * xRange;
    const yShift = (dy / canvas.height) * yRange;

    view.xMin += xShift;
    view.xMax += xShift;
    view.yMin += yShift;
    view.yMax += yShift;

    lastMouseX = e.clientX;
    lastMouseY = e.clientY;

    drawGraph();
});

canvas.addEventListener('mouseup', () => {
    isDragging = false;
});

canvas.addEventListener('mouseleave', () => {
    isDragging = false;
});

canvas.addEventListener('wheel', (e) => {
    e.preventDefault();

    const mousePos = canvasToGraph(e.offsetX, e.offsetY);
    const zoomFactor = e.deltaY > 0 ? 1.1 : 0.9;

    const xRange = view.xMax - view.xMin;
    const yRange = view.yMax - view.yMin;

    const newXRange = xRange * zoomFactor;
    const newYRange = yRange * zoomFactor;

    const xRatio = (mousePos.x - view.xMin) / xRange;
    const yRatio = (mousePos.y - view.yMin) / yRange;

    view.xMin = mousePos.x - newXRange * xRatio;
    view.xMax = mousePos.x + newXRange * (1 - xRatio);
    view.yMin = mousePos.y - newYRange * yRatio;
    view.yMax = mousePos.y + newYRange * (1 - yRatio);

    drawGraph();
});

// Initialize with one equation
document.getElementById('addEquation').click();
