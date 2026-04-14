const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const scoreElement = document.getElementById('score');
const highscoreElement = document.getElementById('highscore');
const startBtn = document.getElementById('startBtn');
const pauseBtn = document.getElementById('pauseBtn');

const gridSize = 20;
const tileCount = canvas.width / gridSize;

let snake = [{x: 10, y: 10}];
let dx = 0;
let dy = 0;
let foodX = 15;
let foodY = 15;
let score = 0;
let highscore = localStorage.getItem('highscore') || 0;
let gameRunning = false;
let gamePaused = false;
let gameLoop;

highscoreElement.textContent = highscore;

// Dschungel-Pflanzen generieren
const plants = [];
for (let i = 0; i < 30; i++) {
    plants.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        size: Math.random() * 15 + 10,
        type: Math.floor(Math.random() * 3)
    });
}

function drawBackground() {
    // Dschungel-Hintergrund
    const gradient = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
    gradient.addColorStop(0, '#2d5a3d');
    gradient.addColorStop(0.5, '#3d6b4d');
    gradient.addColorStop(1, '#2d5a3d');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // Pflanzen zeichnen
    plants.forEach(plant => {
        ctx.fillStyle = 'rgba(34, 139, 34, 0.3)';
        if (plant.type === 0) {
            // Blatt
            ctx.beginPath();
            ctx.ellipse(plant.x, plant.y, plant.size, plant.size * 1.5, Math.PI / 4, 0, Math.PI * 2);
            ctx.fill();
        } else if (plant.type === 1) {
            // Gras
            for (let i = 0; i < 3; i++) {
                ctx.beginPath();
                ctx.moveTo(plant.x + i * 5, plant.y);
                ctx.lineTo(plant.x + i * 5 - 3, plant.y - plant.size);
                ctx.lineWidth = 2;
                ctx.strokeStyle = 'rgba(50, 155, 50, 0.4)';
                ctx.stroke();
            }
        } else {
            // Busch
            ctx.beginPath();
            ctx.arc(plant.x, plant.y, plant.size / 2, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.arc(plant.x - plant.size / 3, plant.y, plant.size / 2.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.arc(plant.x + plant.size / 3, plant.y, plant.size / 2.5, 0, Math.PI * 2);
            ctx.fill();
        }
    });
}

function drawSnake() {
    snake.forEach((segment, index) => {
        const x = segment.x * gridSize;
        const y = segment.y * gridSize;
        
        // Schlangen-Körper mit Schatten
        ctx.shadowColor = 'rgba(0, 0, 0, 0.3)';
        ctx.shadowBlur = 5;
        ctx.shadowOffsetX = 2;
        ctx.shadowOffsetY = 2;
        
        // Körper-Gradient
        const gradient = ctx.createRadialGradient(
            x + gridSize / 2, y + gridSize / 2, 2,
            x + gridSize / 2, y + gridSize / 2, gridSize / 2
        );
        gradient.addColorStop(0, '#90EE90');
        gradient.addColorStop(1, '#32CD32');
        ctx.fillStyle = gradient;
        
        ctx.beginPath();
        ctx.arc(x + gridSize / 2, y + gridSize / 2, gridSize / 2 - 2, 0, Math.PI * 2);
        ctx.fill();
        
        // Schatten zurücksetzen
        ctx.shadowColor = 'transparent';
        ctx.shadowBlur = 0;
        ctx.shadowOffsetX = 0;
        ctx.shadowOffsetY = 0;
        
        // Muster auf dem Körper
        ctx.fillStyle = 'rgba(34, 139, 34, 0.3)';
        ctx.beginPath();
        ctx.arc(x + gridSize / 2, y + gridSize / 2, gridSize / 3, 0, Math.PI * 2);
        ctx.fill();
        
        // Kopf mit Augen und Zunge
        if (index === 0) {
            // Augen
            const eyeOffset = 5;
            const eyeSize = 3;
            
            // Weißer Teil der Augen
            ctx.fillStyle = 'white';
            ctx.beginPath();
            ctx.arc(x + gridSize / 2 - eyeOffset, y + gridSize / 2 - eyeOffset, eyeSize, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.arc(x + gridSize / 2 + eyeOffset, y + gridSize / 2 - eyeOffset, eyeSize, 0, Math.PI * 2);
            ctx.fill();
            
            // Pupillen
            ctx.fillStyle = 'black';
            ctx.beginPath();
            ctx.arc(x + gridSize / 2 - eyeOffset + 1, y + gridSize / 2 - eyeOffset, eyeSize / 2, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.arc(x + gridSize / 2 + eyeOffset + 1, y + gridSize / 2 - eyeOffset, eyeSize / 2, 0, Math.PI * 2);
            ctx.fill();
            
            // Zunge
            if (dx !== 0 || dy !== 0) {
                ctx.strokeStyle = '#FF4444';
                ctx.lineWidth = 2;
                ctx.beginPath();
                const tongueX = x + gridSize / 2 + dx * gridSize / 2;
                const tongueY = y + gridSize / 2 + dy * gridSize / 2;
                ctx.moveTo(x + gridSize / 2, y + gridSize / 2);
                ctx.lineTo(tongueX, tongueY);
                ctx.stroke();
                
                // Zungen-Spitze
                ctx.beginPath();
                ctx.moveTo(tongueX, tongueY);
                ctx.lineTo(tongueX - 2, tongueY - 3);
                ctx.moveTo(tongueX, tongueY);
                ctx.lineTo(tongueX + 2, tongueY - 3);
                ctx.stroke();
            }
        }
    });
}

function drawFood() {
    const x = foodX * gridSize;
    const y = foodY * gridSize;
    
    // Frucht (Apfel)
    ctx.shadowColor = 'rgba(0, 0, 0, 0.3)';
    ctx.shadowBlur = 5;
    ctx.shadowOffsetX = 2;
    ctx.shadowOffsetY = 2;
    
    const gradient = ctx.createRadialGradient(
        x + gridSize / 2 - 3, y + gridSize / 2 - 3, 2,
        x + gridSize / 2, y + gridSize / 2, gridSize / 2
    );
    gradient.addColorStop(0, '#FF6B6B');
    gradient.addColorStop(1, '#CC0000');
    ctx.fillStyle = gradient;
    
    ctx.beginPath();
    ctx.arc(x + gridSize / 2, y + gridSize / 2, gridSize / 2 - 2, 0, Math.PI * 2);
    ctx.fill();
    
    // Stiel
    ctx.strokeStyle = '#8B4513';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + gridSize / 2, y + gridSize / 2 - gridSize / 2 + 2);
    ctx.lineTo(x + gridSize / 2, y + gridSize / 2 - gridSize / 2 - 3);
    ctx.stroke();
    
    // Blatt
    ctx.fillStyle = '#228B22';
    ctx.beginPath();
    ctx.ellipse(x + gridSize / 2 + 3, y + gridSize / 2 - gridSize / 2 - 2, 3, 5, Math.PI / 4, 0, Math.PI * 2);
    ctx.fill();
    
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 0;
}

function moveSnake() {
    if (!gameRunning || gamePaused) return;
    
    const head = {x: snake[0].x + dx, y: snake[0].y + dy};
    
    // Kollision mit Wand
    if (head.x < 0 || head.x >= tileCount || head.y < 0 || head.y >= tileCount) {
        gameOver();
        return;
    }
    
    // Kollision mit sich selbst
    for (let segment of snake) {
        if (head.x === segment.x && head.y === segment.y) {
            gameOver();
            return;
        }
    }
    
    snake.unshift(head);
    
    // Essen aufsammeln
    if (head.x === foodX && head.y === foodY) {
        score += 10;
        scoreElement.textContent = score;
        generateFood();
        
        if (score > highscore) {
            highscore = score;
            highscoreElement.textContent = highscore;
            localStorage.setItem('highscore', highscore);
        }
    } else {
        snake.pop();
    }
}

function generateFood() {
    foodX = Math.floor(Math.random() * tileCount);
    foodY = Math.floor(Math.random() * tileCount);
    
    // Überprüfen, ob Essen auf Schlange landet
    for (let segment of snake) {
        if (foodX === segment.x && foodY === segment.y) {
            generateFood();
            return;
        }
    }
}

function gameOver() {
    gameRunning = false;
    clearInterval(gameLoop);
    
    ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    ctx.fillStyle = 'white';
    ctx.font = 'bold 48px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('Game Over!', canvas.width / 2, canvas.height / 2 - 20);
    
    ctx.font = '24px Arial';
    ctx.fillText(`Punkte: ${score}`, canvas.width / 2, canvas.height / 2 + 20);
    ctx.fillText('Drücke "Spiel Starten"', canvas.width / 2, canvas.height / 2 + 60);
    
    startBtn.textContent = 'Neues Spiel';
}

function draw() {
    drawBackground();
    drawFood();
    drawSnake();
}

function gameLoopFunction() {
    moveSnake();
    draw();
}

function startGame() {
    snake = [{x: 10, y: 10}];
    dx = 1;
    dy = 0;
    score = 0;
    scoreElement.textContent = score;
    gameRunning = true;
    gamePaused = false;
    generateFood();
    
    if (gameLoop) clearInterval(gameLoop);
    gameLoop = setInterval(gameLoopFunction, 100);
    
    startBtn.textContent = 'Neustarten';
}

function togglePause() {
    if (!gameRunning) return;
    
    gamePaused = !gamePaused;
    pauseBtn.textContent = gamePaused ? 'Fortsetzen' : 'Pause';
    
    if (gamePaused) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = 'white';
        ctx.font = 'bold 48px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('PAUSE', canvas.width / 2, canvas.height / 2);
    }
}

// Event Listeners
document.addEventListener('keydown', (e) => {
    if (!gameRunning) return;
    
    switch(e.key) {
        case 'ArrowUp':
            if (dy === 0) { dx = 0; dy = -1; }
            break;
        case 'ArrowDown':
            if (dy === 0) { dx = 0; dy = 1; }
            break;
        case 'ArrowLeft':
            if (dx === 0) { dx = -1; dy = 0; }
            break;
        case 'ArrowRight':
            if (dx === 0) { dx = 1; dy = 0; }
            break;
    }
});

startBtn.addEventListener('click', startGame);
pauseBtn.addEventListener('click', togglePause);

// Initial draw
draw();