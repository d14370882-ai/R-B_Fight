let p1, p2;
let healthPack = null;
let trap = null; 
let gameState = "PLAY";

// --- 錄影相關變數 ---
let canvasElement;
let mediaRecorder;
let recordedChunks = [];
let isRecording = false;

function setup() {
  let canvas = createCanvas(800, 400);
  canvasElement = canvas.elt; // 取得 HTML5 Canvas 元素
  resetGame();

  // 建立錄影按鈕
  let btn = createButton('開始/停止 錄影');
  btn.position(10, 70);
  btn.mousePressed(toggleRecording);
}

function toggleRecording() {
  if (!isRecording) {
    startRecording();
    isRecording = true;
  } else {
    stopRecording();
    isRecording = false;
  }
}

function startRecording() {
  recordedChunks = [];
  // 捕捉 Canvas 流 (每秒 30 影格)
  let stream = canvasElement.captureStream(30);
  mediaRecorder = new MediaRecorder(stream, {
    mimeType: 'video/webm;codecs=vp9' // 大多數現代瀏覽器支援
  });

  mediaRecorder.ondataavailable = (event) => {
    if (event.data.size > 0) {
      recordedChunks.push(event.data);
    }
  };

  mediaRecorder.onstop = saveVideo;
  mediaRecorder.start();
  console.log("錄影開始...");
}

function stopRecording() {
  mediaRecorder.stop();
  console.log("錄影結束，準備下載...");
}

function saveVideo() {
  let blob = new Blob(recordedChunks, { type: 'video/webm' });
  let url = URL.createObjectURL(blob);
  let a = document.createElement('a');
  a.href = url;
  a.download = 'my_gameplay.webm'; // 下載檔名
  a.click();
  window.URL.revokeObjectURL(url);
}

function draw() {
  background(50);
  
  stroke(100);
  line(0, height - 20, width, height - 20);

  if (gameState === "PLAY") {
    if ((p1.hp < 40 || p2.hp < 40) && healthPack === null) {
      if (random(100) < 0.5) healthPack = new HealthPack();
    }
    if (trap === null && random(100) < 0.8) {
      trap = new MovingTrap();
    }

    p1.update(p2);
    p2.update(p1);
    
    if (healthPack) {
      if (healthPack.checkPickup(p1)) { p1.hp = min(100, p1.hp + 25); healthPack = null; }
      else if (healthPack && healthPack.checkPickup(p2)) { p2.hp = min(100, p2.hp + 25); healthPack = null; }
    }

    if (trap) {
      trap.update();
      if (trap.checkTrigger(p1)) { p1.stun(500); trap = null; }
      else if (trap && trap.checkTrigger(p2)) { p2.stun(500); trap = null; }
    }

    if (healthPack) healthPack.display();
    if (trap) trap.display();
    p1.display();
    p2.display();
    
    drawUI();
    
    if (p1.hp <= 0) gameState = "P2_WIN";
    if (p2.hp <= 0) gameState = "P1_WIN";
  } else {
    showGameOver();
  }
}

function drawUI() {
  noStroke();
  // 錄影狀態提示
  if (isRecording) {
    fill(255, 0, 0);
    ellipse(width/2, 20, 10, 10);
    textAlign(CENTER);
    text("REC", width/2 + 25, 25);
  }

  // P1 UI
  fill(30); rect(40, 20, 310, 45, 5);
  fill(255, 0, 0); rect(45, 42, 300, 15);
  fill(0, 255, 0); rect(45, 42, p1.hp * 3, 15);
  fill(255); textSize(14); textAlign(LEFT);
  text("P1: WASD | J攻擊 K防禦", 45, 36);

  // P2 UI
  fill(30); rect(width - 350, 20, 310, 45, 5);
  fill(255, 0, 0); rect(width - 345, 42, 300, 15);
  fill(0, 255, 0); rect(width - 345, 42, p2.hp * 3, 15);
  fill(255); textAlign(RIGHT);
  text("P2: 方向鍵 | 小鍵盤1攻擊 2防禦", width - 45, 36);
}

function showGameOver() {
  fill(0, 180);
  rect(0, 0, width, height);
  textAlign(CENTER, CENTER);
  fill(255); textSize(50);
  let msg = (gameState === "P1_WIN") ? "PLAYER 1 獲獲勝！" : "PLAYER 2 獲獲勝！";
  text(msg, width / 2, height / 2 - 20);
  textSize(20); text("按下 'R' 鍵重新挑戰", width / 2, height / 2 + 40);
  if (keyIsDown(82)) resetGame();
}

function resetGame() {
  p1 = new Player(150, height - 100, color(50, 150, 255), {
    up: 87, down: 83, left: 65, right: 68, atk: 74, def: 75 
  });
  p2 = new Player(width - 200, height - 100, color(255, 80, 80), {
    up: UP_ARROW, down: DOWN_ARROW, left: LEFT_ARROW, right: RIGHT_ARROW, 
    atk: 97, def: 98
  });
  healthPack = null; trap = null; gameState = "PLAY";
}

// ---------------------------------------------------------
// 類別定義（HealthPack, MovingTrap, Player）保持不變
// ---------------------------------------------------------

function collide(ox, oy, os, os2, p) {
  return (ox < p.x + p.w && ox + os > p.x && oy < p.y + p.h && oy + os2 > p.y);
}

class HealthPack {
  constructor() {
    this.x = random(100, width - 100);
    this.y = random(150, height - 100);
    this.size = 25;
  }
  display() {
    fill(255); rect(this.x, this.y, this.size, this.size, 5);
    fill(0, 200, 0); rect(this.x+10, this.y+4, 5, 17); rect(this.x+4, this.y+10, 17, 5);
  }
  checkPickup(p) { return collide(this.x, this.y, this.size, this.size, p); }
}

class MovingTrap {
  constructor() {
    this.x = random(100, width - 100);
    this.y = random(150, height - 150);
    this.size = 20;
    this.vx = random(-3, 3);
    this.vy = random(-3, 3);
  }
  update() {
    this.x += this.vx; this.y += this.vy;
    if (this.x < 0 || this.x > width - this.size) this.vx *= -1;
    if (this.y < 0 || this.y > height - this.size - 20) this.vy *= -1;
    if (random(100) < 2) {
      this.vx += random(-1, 1); this.vy += random(-1, 1);
      this.vx = constrain(this.vx, -4, 4); this.vy = constrain(this.vy, -4, 4);
    }
  }
  display() {
    push(); translate(this.x + 10, this.y + 10); rotate(frameCount * 0.2);
    fill(255, random(100, 255), 0); rect(-10, -10, 20, 20, 3);
    fill(0); textSize(14); textAlign(CENTER, CENTER); text("!", 0, 0);
    pop();
    fill(255, 200, 0, 100); ellipse(this.x + 10, this.y + 10, 30, 30);
  }
  checkTrigger(p) { return collide(this.x, this.y, this.size, this.size, p); }
}

class Player {
  constructor(x, y, col, keys) {
    this.x = x; this.y = y; this.w = 50; this.h = 80;
    this.color = col; this.keys = keys; this.hp = 100;
    this.speed = 5; this.isAttacking = false; this.isDefending = false;
    this.atkTimer = 0; this.stunUntil = 0; this.dir = (x < width/2) ? 1 : -1; 
  }
  stun(duration) {
    this.stunUntil = millis() + duration;
    this.isAttacking = false; this.isDefending = false;
  }
  update(opponent) {
    if (millis() < this.stunUntil) return;
    this.isDefending = keyIsDown(this.keys.def);
    if (!this.isDefending) {
      if (keyIsDown(this.keys.left)) { this.x -= this.speed; this.dir = -1; }
      if (keyIsDown(this.keys.right)) { this.x += this.speed; this.dir = 1; }
      if (keyIsDown(this.keys.up)) this.y -= this.speed;
      if (keyIsDown(this.keys.down)) this.y += this.speed;
    }
    this.x = constrain(this.x, 0, width - this.w);
    this.y = constrain(this.y, 0, height - this.h - 20);
    if (keyIsDown(this.keys.atk) && !this.isAttacking && !this.isDefending) {
      this.isAttacking = true; this.atkTimer = 12; this.checkHit(opponent);
    }
    if (this.isAttacking) {
      this.atkTimer--;
      if (this.atkTimer <= 0) this.isAttacking = false;
    }
  }
  checkHit(target) {
    let atkRange = 60;
    let atkX = (this.dir === 1) ? this.x + this.w : this.x - atkRange;
    if (collide(atkX, this.y, atkRange, this.h, target)) {
      if (target.isDefending) return; 
      target.hp -= 12; target.x += this.dir * 40;
    }
  }
  display() {
    push();
    let isStunned = millis() < this.stunUntil;
    if (this.isDefending) {
      stroke(255, 200); strokeWeight(6); noFill();
      ellipse(this.x + this.w/2, this.y + this.h/2, 100, 110);
    }
    noStroke(); fill(isStunned ? 100 : this.color); rect(this.x, this.y, this.w, this.h, 5);
    fill(255); let eyeX = (this.dir === 1) ? this.x + 32 : this.x + 8;
    if (isStunned) { textSize(16); text("X X", eyeX-5, this.y + 25); }
    else { rect(eyeX, this.y + 15, 10, 10); }
    if (this.isAttacking) {
      fill(255, 255, 0, 200);
      let swingX = (this.dir === 1) ? this.x + this.w : this.x - 50;
      rect(swingX, this.y + 30, 50, 20, 5);
    }
    pop();
  }
}