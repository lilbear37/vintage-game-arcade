
let currentGameInstance = null;

function openGame(gameId) {
    document.getElementById('menu-view').classList.remove('active');

    // Set up game view instructions
    const instructions = document.querySelector('.instructions-panel ul');
    const keyHint = document.querySelector('.key-hint .key');
    const keyLabel = document.querySelector('.key-hint');

    if (gameId === 'bubble-shooter') {
        document.getElementById('game-view').classList.add('active');
        instructions.innerHTML = `
            <li><strong>Aim:</strong> Move Mouse</li>
            <li><strong>Shoot:</strong> Left Click</li>
            <li><strong>Clear:</strong> Match 3+ bubbles</li>
        `;
        keyLabel.innerHTML = '<span class="key">R</span> Restart';

        if (currentGameInstance && currentGameInstance instanceof BubbleShooterGame) {
            currentGameInstance.restart();
            currentGameInstance.start();
        } else {
            if (currentGameInstance) currentGameInstance.destroy(); // Cleanup previous
            currentGameInstance = new BubbleShooterGame('bubble-canvas');
            window.bubbleGame = currentGameInstance; // legacy fallback
            currentGameInstance.start();
        }
    }
    else if (gameId === 'fishing') {
        document.getElementById('game-view').classList.add('active');
        instructions.innerHTML = `
            <li><strong>Move:</strong> Mouse / Arrow keys</li>
            <li><strong>Drop:</strong> Left Click / Space</li>
            <li><strong>Win:</strong> Catch 10 fish!</li>
        `;
        keyLabel.innerHTML = '<span class="key">R</span> Reset';

        if (currentGameInstance) currentGameInstance.destroy();
        currentGameInstance = new FishingGame('bubble-canvas');
        currentGameInstance.start();
    }
    else if (gameId === 'snake') {
        document.getElementById('game-view').classList.add('active');
        instructions.innerHTML = `
            <li><strong>Move:</strong> Arrows / WASD</li>
            <li><strong>Eat:</strong> Bugs 🐞</li>
            <li><strong>Avoid:</strong> Walls & Self</li>
        `;
        keyLabel.innerHTML = '<span class="key">R</span> Restart';

        if (currentGameInstance) currentGameInstance.destroy();
        currentGameInstance = new SnakeGame('bubble-canvas');
        currentGameInstance.start();
    }
    else if (gameId === 'solitaire') {
        document.getElementById('game-view').classList.add('active');
        instructions.innerHTML = `
            <li><strong>Drag:</strong> Move cards</li>
            <li><strong>Double-click:</strong> Auto-move</li>
            <li><strong>Stock:</strong> Click to draw</li>
        `;
        keyLabel.innerHTML = '<span class="key">R</span> Restart';

        if (currentGameInstance) currentGameInstance.destroy();
        currentGameInstance = new SolitaireGame('bubble-canvas');
        currentGameInstance.start();
    }
}

function showMenu() {
    document.getElementById('game-view').classList.remove('active');
    document.getElementById('menu-view').classList.add('active');

    if (currentGameInstance) {
        currentGameInstance.stop();
    }
}

// Global Navigation Input
window.addEventListener('keydown', (e) => {
    // Only if game view is active
    if (document.getElementById('game-view').classList.contains('active')) {
        if (e.code === 'Escape') {
            showMenu();
        }
    }
});
