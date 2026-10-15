// CANVAS
const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');
const w = canvas.width;
const h = canvas.height;

// SPRITES DEL PERSONAJE (desde el HTML)
const spriteParado = document.getElementById("spriteFrente");
const spriteAndar1 = document.getElementById("spriteIzquierda");
const spriteAndar2 = document.getElementById("spriteDerecha");

let frame = 0;
let frameTimer = 0;

// IMÁGENES DE LA COMIDA (desde el HTML)
const foodImages = [
    document.getElementById("hotdog"),
    document.getElementById("coke"),
    document.getElementById("galleta"),
    document.getElementById("pizza"),
    document.getElementById("burger")
];

// IMAGEN DE ALERTA
const alertImg = document.getElementById("alerta");

// SONIDOS
const bgMusic = new Audio("audio/fondo.mp3");
bgMusic.loop = true;
bgMusic.volume = 0.5;

const eatSound = new Audio("audio/eat.mp3");
eatSound.volume = 0.7;

// JUGADOR
const player = { x: w / 2, y: h / 2, r: 20, inventory: 0, vx: 0, vy: 0 };

// VARIABLES DEL JUEGO
let foods = [];
let spawnTime = 0;
let lastTime = 0;
const keys = {};
let level = 1;
let foodsEatenThisLevel = 0;
let missedFoods = 0;
let paused = false;
let gameCompleted = false;

// ALERTA 
let showAlerta = false;
let alertaTimer = 0;
let alertaX = 0;
let alertaY = 0;
const alertaSize = 40;

// MENSAJE DE NIVEL
let levelMessage = "";
let levelMessageTimer = 0;

function showLevelMessage(text) {
    levelMessage = text;
    levelMessageTimer = 2;
}

// PANTALLA DE INICIO
document.getElementById("startBtn").addEventListener("click", () => {
    document.getElementById("startScreen").style.display = "none";
    canvas.style.display = "block";
    bgMusic.play().catch(() => { });
});

// TECLADO
window.addEventListener('keydown', e => {
    keys[e.keyCode] = true;
    if (e.keyCode === 32 && !gameCompleted) {
        paused = !paused;
        if (paused) bgMusic.pause();
        else bgMusic.play();
    }
});
window.addEventListener('keyup', e => keys[e.keyCode] = false);

// DIBUJAR PERSONAJE
function drawPlayer() {
    let img;

    if (player.vx === 0 && player.vy === 0) {
        img = spriteParado;
    } else {
        img = frame === 0 ? spriteAndar1 : spriteAndar2;
    }

    const scale = player.r / 300;
    ctx.save();
    ctx.translate(player.x, player.y);
    if (player.vx < 0) ctx.scale(-1, 1);
    ctx.drawImage(img, -img.width * scale / 2, -img.height * scale / 2, img.width * scale, img.height * scale);
    ctx.restore();
}

// BAJAR NIVEL
function loseLevel() {
    if (level > 1) level--;
    foodsEatenThisLevel = 0;
    missedFoods = 0;
    player.inventory = 0;
    player.r = 20;
    showAlerta = false; 
    foods = [];
    showLevelMessage("Has perdido 5 comidas. Nivel " + level);
}

// ACTUALIZAR JUEGO
function update(dt) {
    if (paused || gameCompleted) return;

    // MOVER JUGADOR
    player.vx = keys[37] ? -250 : keys[39] ? 250 : 0;
    player.vy = keys[38] ? -250 : keys[40] ? 250 : 0;
    player.x += player.vx * dt;
    player.y += player.vy * dt;

    // ANIMACIÓN DE CAMINAR
    if (player.vx !== 0 || player.vy !== 0) {
        frameTimer += dt;
        if (frameTimer > 0.2) {
            frame = (frame + 1) % 2;
            frameTimer = 0;
        }
    } else {
        frame = 0;
        frameTimer = 0;
    }

    // PORTAL
    if (player.x < -player.r) player.x = w + player.r;
    if (player.x > w + player.r) player.x = -player.r;
    if (player.y < -player.r) player.y = h + player.r;
    if (player.y > h + player.r) player.y = -player.r;

    // TAMAÑO DEL JUGADOR según inventario
    player.r = Math.min(80 + player.inventory * 15, 250);

    // GENERAR COMIDA
    spawnTime += dt * 1000;
    if (spawnTime > 1000) {
        foods.push({
            x: Math.random() * w,
            y: -20,
            r: 35,
            vy: 150 * (1 + (level - 1) * 0.20),
            img: foodImages[Math.floor(Math.random() * foodImages.length)]
        });
        spawnTime = 0;
    }

    // MOVER Y COLISIONAR COMIDA
    for (let i = foods.length - 1; i >= 0; i--) {
        const f = foods[i];
        f.y += f.vy * dt;

        // COMIDA PERDIDA
        if (f.y > h + f.r) {
            foods.splice(i, 1);
            missedFoods++;
            if (missedFoods >= 5) loseLevel();
            continue;
        }

        // COLISIÓN CON JUGADOR
        const dx = player.x - f.x;
        const dy = player.y - f.y;
        if (Math.sqrt(dx * dx + dy * dy) < (player.r + f.r) * 0.6) {
            eatSound.currentTime = 0;
            eatSound.play();
            player.inventory++;
            foodsEatenThisLevel++;
            foods.splice(i, 1);

            // SUBIR NIVEL
            if (foodsEatenThisLevel >= 30) {
                if (level < 6) {
                    level++;
                    foodsEatenThisLevel = 0;
                    missedFoods = 0;
                    player.inventory = 0;
                    player.r = 20;
                    foods = [];
                    showLevelMessage("¡Nivel " + level + "!");
                } else {
                    gameCompleted = true;
                    bgMusic.pause();
                }
            }

            // ACTIVAR ALERTA 
            if (player.inventory >= 10) {
                showAlerta = true;
                alertaTimer = 10;
                alertaX = Math.random() * (w - alertaSize * 2) + alertaSize;
                alertaY = Math.random() * (h - alertaSize * 2) + alertaSize;
                bgMusic.pause();
            }
        }
    }

    // ALERTA 
    if (showAlerta) {
        alertaTimer -= dt;
        if (alertaTimer <= 0) { showAlerta = false; bgMusic.play(); }

        const dx = player.x - alertaX;
        const dy = player.y - alertaY;
        if (Math.sqrt(dx * dx + dy * dy) < alertaSize + 30) {
            showAlerta = false;
            player.r = 20;
            player.inventory = 0;
            bgMusic.play();
        }
    }
}

// DIBUJAR
function draw() {
    ctx.clearRect(0, 0, w, h);

    drawPlayer();

    // DIBUJAR COMIDA
    for (const f of foods) {
        ctx.drawImage(f.img, f.x - f.r, f.y - f.r, f.r * 2, f.r * 2);
    }

    // DIBUJAR ALERTA 
    if (showAlerta)
        ctx.drawImage(alertImg, alertaX - alertaSize, alertaY - alertaSize, alertaSize * 2, alertaSize * 2);

    // HUD
    ctx.fillStyle = 'black';
    ctx.font = 'bold 24px Arial';
    ctx.textAlign = 'left';
    ctx.fillText("Nivel: " + level, 20, 40);
    ctx.fillText("Comidas: " + foodsEatenThisLevel + "/30", 20, 75);
    ctx.fillText("Perdidas: " + missedFoods + "/5", 20, 110);

    // MENSAJE DE NIVEL
    if (levelMessageTimer > 0) {
        levelMessageTimer -= 1 / 60;
        ctx.fillStyle = "rgba(0,0,0,0.6)";
        ctx.fillRect(w / 2 - 250, h / 2 - 60, 500, 120);
        ctx.fillStyle = "white";
        ctx.font = "bold 32px Arial";
        ctx.textAlign = "center";
        ctx.fillText(levelMessage, w / 2, h / 2);
        ctx.textAlign = "left";
    }

    // PANTALLA DE FIN
    if (gameCompleted) {
        ctx.fillStyle = "rgba(0,0,0,0.75)";
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = "#ffcc00";
        ctx.font = "bold 42px Arial";
        ctx.textAlign = "center";
        ctx.fillText("¡Has completado todos los niveles!", w / 2, h / 2 - 20);
        ctx.fillStyle = "white";
        ctx.font = "bold 26px Arial";
        ctx.fillText("¡Eres un campeón comilón!", w / 2, h / 2 + 40);
        ctx.textAlign = "left";
    }
}

// BUCLE PRINCIPAL
function loop(time) {
    const dt = Math.min(1 / 60, (time - lastTime) / 1000);
    lastTime = time;
    update(dt);
    draw();
    requestAnimationFrame(loop);
}

requestAnimationFrame(loop);