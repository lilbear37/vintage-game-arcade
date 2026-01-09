/**
 * Klondike Solitaire (接龍)
 */

class SolitaireGame {
    constructor(canvasId) {
        this.canvas = document.getElementById(canvasId);
        this.ctx = this.canvas.getContext('2d');
        this.running = false;

        // Card dimensions
        this.CARD_WIDTH = 70;
        this.CARD_HEIGHT = 95;
        this.CARD_SPACING = 20;
        this.TABLEAU_OFFSET = 25; // Vertical spacing for face-down cards

        // Colors
        this.BG_COLOR = '#FFFF00'; // Neon yellow
        this.CARD_BACK = '#000080'; // Navy blue
        this.CARD_FRONT = '#ffffff';

        // Game state
        this.deck = [];
        this.tableau = [[], [], [], [], [], [], []]; // 7 columns
        this.foundation = [[], [], [], []]; // 4 piles (hearts, diamonds, clubs, spades)
        this.stock = [];
        this.waste = [];

        // Drag state
        this.dragging = false;
        this.dragCards = [];
        this.dragFrom = null;
        this.dragOffset = { x: 0, y: 0 };
        this.mouseX = 0;
        this.mouseY = 0;

        // Input handlers
        this.handleMouseDown = (e) => this.onMouseDown(e);
        this.handleMouseMove = (e) => this.onMouseMove(e);
        this.handleMouseUp = (e) => this.onMouseUp(e);
        this.handleDblClick = (e) => this.onDoubleClick(e);

        this.canvas.addEventListener('mousedown', this.handleMouseDown);
        this.canvas.addEventListener('mousemove', this.handleMouseMove);
        this.canvas.addEventListener('mouseup', this.handleMouseUp);
        this.canvas.addEventListener('dblclick', this.handleDblClick);

        this.restart();
    }

    destroy() {
        this.stop();
        this.canvas.removeEventListener('mousedown', this.handleMouseDown);
        this.canvas.removeEventListener('mousemove', this.handleMouseMove);
        this.canvas.removeEventListener('mouseup', this.handleMouseUp);
        this.canvas.removeEventListener('dblclick', this.handleDblClick);
    }

    restart() {
        this.createDeck();
        this.shuffle();
        this.deal();
        this.start();
    }

    start() {
        if (!this.running) {
            this.running = true;
            this.loop();
        }
    }

    stop() {
        this.running = false;
    }

    createDeck() {
        const suits = ['♠', '♥', '♦', '♣'];
        const values = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
        this.deck = [];

        for (let suit of suits) {
            for (let i = 0; i < values.length; i++) {
                this.deck.push({
                    suit: suit,
                    value: values[i],
                    rank: i + 1, // A=1, K=13
                    color: (suit === '♥' || suit === '♦') ? 'red' : 'black',
                    faceUp: false
                });
            }
        }
    }

    shuffle() {
        for (let i = this.deck.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [this.deck[i], this.deck[j]] = [this.deck[j], this.deck[i]];
        }
    }

    deal() {
        this.tableau = [[], [], [], [], [], [], []];
        this.foundation = [[], [], [], []];
        this.stock = [];
        this.waste = [];

        let deckIndex = 0;

        // Deal to tableau (1 to 7 cards)
        for (let col = 0; col < 7; col++) {
            for (let row = 0; row <= col; row++) {
                const card = this.deck[deckIndex++];
                card.faceUp = (row === col); // Only top card face up
                this.tableau[col].push(card);
            }
        }

        // Remaining cards to stock
        while (deckIndex < this.deck.length) {
            this.deck[deckIndex].faceUp = false;
            this.stock.push(this.deck[deckIndex++]);
        }
    }

    getCardAt(x, y) {
        // Check waste pile
        if (this.waste.length > 0) {
            const pos = this.getWastePosition();
            if (this.isPointInCard(x, y, pos.x, pos.y)) {
                return { type: 'waste', index: this.waste.length - 1 };
            }
        }

        // Check tableau
        for (let col = 0; col < 7; col++) {
            const pile = this.tableau[col];
            for (let i = pile.length - 1; i >= 0; i--) {
                const pos = this.getTableauCardPosition(col, i);
                if (this.isPointInCard(x, y, pos.x, pos.y)) {
                    return { type: 'tableau', col: col, index: i };
                }
            }
        }

        // Check foundation
        for (let i = 0; i < 4; i++) {
            if (this.foundation[i].length > 0) {
                const pos = this.getFoundationPosition(i);
                if (this.isPointInCard(x, y, pos.x, pos.y)) {
                    return { type: 'foundation', pile: i };
                }
            }
        }

        // Check stock pile
        const stockPos = this.getStockPosition();
        if (this.isPointInCard(x, y, stockPos.x, stockPos.y)) {
            return { type: 'stock' };
        }

        return null;
    }

    isPointInCard(px, py, cx, cy) {
        return px >= cx && px <= cx + this.CARD_WIDTH &&
            py >= cy && py <= cy + this.CARD_HEIGHT;
    }

    getStockPosition() {
        return { x: 20, y: 20 };
    }

    getWastePosition() {
        return { x: 110, y: 20 };
    }

    getFoundationPosition(pile) {
        return { x: 320 + pile * 90, y: 20 };
    }

    getTableauCardPosition(col, index) {
        const pile = this.tableau[col];
        let offsetY = 0;
        for (let i = 0; i < index; i++) {
            offsetY += pile[i].faceUp ? this.TABLEAU_OFFSET : 15;
        }
        return {
            x: 20 + col * 90,
            y: 140 + offsetY
        };
    }

    onMouseDown(e) {
        const rect = this.canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;

        const clicked = this.getCardAt(x, y);

        if (!clicked) return;

        if (clicked.type === 'stock') {
            this.drawFromStock();
            return;
        }

        // Start dragging
        if (clicked.type === 'tableau') {
            const pile = this.tableau[clicked.col];
            const card = pile[clicked.index];

            if (!card.faceUp) return;

            // Drag this card and all cards on top
            this.dragCards = pile.slice(clicked.index);
            this.dragFrom = { type: 'tableau', col: clicked.col, index: clicked.index };

            const pos = this.getTableauCardPosition(clicked.col, clicked.index);
            this.dragOffset = { x: x - pos.x, y: y - pos.y };
            this.dragging = true;
        } else if (clicked.type === 'waste') {
            this.dragCards = [this.waste[this.waste.length - 1]];
            this.dragFrom = { type: 'waste' };

            const pos = this.getWastePosition();
            this.dragOffset = { x: x - pos.x, y: y - pos.y };
            this.dragging = true;
        }

        this.mouseX = x;
        this.mouseY = y;
    }

    onMouseMove(e) {
        const rect = this.canvas.getBoundingClientRect();
        this.mouseX = e.clientX - rect.left;
        this.mouseY = e.clientY - rect.top;
    }

    onMouseUp(e) {
        if (!this.dragging) return;

        const rect = this.canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;

        // Find drop target
        let dropped = false;

        // Try foundation
        for (let i = 0; i < 4; i++) {
            const pos = this.getFoundationPosition(i);
            if (this.isPointInCard(x, y, pos.x, pos.y)) {
                if (this.canMoveToFoundation(this.dragCards[0], i)) {
                    this.moveToFoundation(i);
                    dropped = true;
                }
                break;
            }
        }

        // Try tableau
        if (!dropped) {
            for (let col = 0; col < 7; col++) {
                const pile = this.tableau[col];
                let testY = 140;
                if (pile.length > 0) {
                    const lastCard = pile[pile.length - 1];
                    const pos = this.getTableauCardPosition(col, pile.length - 1);
                    testY = pos.y + this.CARD_HEIGHT / 2;
                }

                const testX = 20 + col * 90;
                if (x >= testX && x <= testX + this.CARD_WIDTH && y >= testY - 40) {
                    if (this.canMoveToTableau(this.dragCards, col)) {
                        this.moveToTableau(col);
                        dropped = true;
                    }
                    break;
                }
            }
        }

        // Return cards if not dropped
        if (!dropped) {
            // Return to original position (already there)
        } else {
            // Remove from source
            if (this.dragFrom.type === 'tableau') {
                this.tableau[this.dragFrom.col].splice(this.dragFrom.index);
                // Flip top card
                const pile = this.tableau[this.dragFrom.col];
                if (pile.length > 0 && !pile[pile.length - 1].faceUp) {
                    pile[pile.length - 1].faceUp = true;
                }
            } else if (this.dragFrom.type === 'waste') {
                this.waste.pop();
            }
        }

        this.dragging = false;
        this.dragCards = [];
        this.dragFrom = null;
    }

    onDoubleClick(e) {
        const rect = this.canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;

        const clicked = this.getCardAt(x, y);
        if (!clicked) return;

        let card = null;
        let fromType = null;
        let fromData = null;

        if (clicked.type === 'tableau') {
            const pile = this.tableau[clicked.col];
            if (clicked.index !== pile.length - 1) return; // Only top card
            card = pile[clicked.index];
            fromType = 'tableau';
            fromData = clicked.col;
        } else if (clicked.type === 'waste') {
            card = this.waste[this.waste.length - 1];
            fromType = 'waste';
        }

        if (!card) return;

        // Try to auto-move to foundation
        for (let i = 0; i < 4; i++) {
            if (this.canMoveToFoundation(card, i)) {
                this.foundation[i].push(card);

                if (fromType === 'tableau') {
                    this.tableau[fromData].pop();
                    const pile = this.tableau[fromData];
                    if (pile.length > 0 && !pile[pile.length - 1].faceUp) {
                        pile[pile.length - 1].faceUp = true;
                    }
                } else if (fromType === 'waste') {
                    this.waste.pop();
                }
                break;
            }
        }
    }

    drawFromStock() {
        if (this.stock.length === 0) {
            // Reset stock from waste
            while (this.waste.length > 0) {
                const card = this.waste.pop();
                card.faceUp = false;
                this.stock.push(card);
            }
        } else {
            // Draw 3 cards (or less)
            for (let i = 0; i < 3 && this.stock.length > 0; i++) {
                const card = this.stock.pop();
                card.faceUp = true;
                this.waste.push(card);
            }
        }
    }

    canMoveToFoundation(card, pile) {
        if (!card) return false;

        const foundation = this.foundation[pile];

        if (foundation.length === 0) {
            return card.rank === 1; // Only Ace
        }

        const topCard = foundation[foundation.length - 1];
        return card.suit === topCard.suit && card.rank === topCard.rank + 1;
    }

    canMoveToTableau(cards, col) {
        if (cards.length === 0) return false;

        const pile = this.tableau[col];
        const movingCard = cards[0];

        if (pile.length === 0) {
            return movingCard.rank === 13; // Only King on empty
        }

        const topCard = pile[pile.length - 1];
        return topCard.color !== movingCard.color &&
            topCard.rank === movingCard.rank + 1;
    }

    moveToFoundation(pile) {
        this.foundation[pile].push(this.dragCards[0]);
    }

    moveToTableau(col) {
        this.tableau[col].push(...this.dragCards);
    }

    drawCard(card, x, y, faceUp = true) {
        // Card background
        this.ctx.fillStyle = faceUp ? this.CARD_FRONT : this.CARD_BACK;
        this.ctx.strokeStyle = '#000';
        this.ctx.lineWidth = 2;

        this.ctx.beginPath();
        this.ctx.roundRect(x, y, this.CARD_WIDTH, this.CARD_HEIGHT, 5);
        this.ctx.fill();
        this.ctx.stroke();

        if (faceUp && card) {
            // Draw suit and value
            this.ctx.fillStyle = card.color;
            this.ctx.font = 'bold 16px Arial';
            this.ctx.textAlign = 'left';
            this.ctx.fillText(card.value, x + 5, y + 20);

            this.ctx.font = '24px Arial';
            this.ctx.textAlign = 'center';
            this.ctx.fillText(card.suit, x + this.CARD_WIDTH / 2, y + this.CARD_HEIGHT / 2 + 8);

            this.ctx.font = 'bold 12px Arial';
            this.ctx.textAlign = 'right';
            this.ctx.fillText(card.value, x + this.CARD_WIDTH - 5, y + this.CARD_HEIGHT - 5);
        }
    }

    draw() {
        // Background
        this.ctx.fillStyle = this.BG_COLOR;
        this.ctx.fillRect(0, 0, 800, 600);

        // Stock pile
        const stockPos = this.getStockPosition();
        if (this.stock.length > 0) {
            this.drawCard(null, stockPos.x, stockPos.y, false);
        } else {
            // Empty stock outline
            this.ctx.strokeStyle = '#ffffff';
            this.ctx.lineWidth = 2;
            this.ctx.setLineDash([5, 5]);
            this.ctx.strokeRect(stockPos.x, stockPos.y, this.CARD_WIDTH, this.CARD_HEIGHT);
            this.ctx.setLineDash([]);
        }

        // Waste pile
        if (this.waste.length > 0) {
            const wastePos = this.getWastePosition();
            const card = this.waste[this.waste.length - 1];
            this.drawCard(card, wastePos.x, wastePos.y, true);
        }

        // Foundation
        for (let i = 0; i < 4; i++) {
            const pos = this.getFoundationPosition(i);
            if (this.foundation[i].length > 0) {
                const card = this.foundation[i][this.foundation[i].length - 1];
                this.drawCard(card, pos.x, pos.y, true);
            } else {
                // Empty foundation outline
                this.ctx.strokeStyle = '#ffffff';
                this.ctx.lineWidth = 2;
                this.ctx.setLineDash([5, 5]);
                this.ctx.strokeRect(pos.x, pos.y, this.CARD_WIDTH, this.CARD_HEIGHT);
                this.ctx.setLineDash([]);
            }
        }

        // Tableau
        for (let col = 0; col < 7; col++) {
            const pile = this.tableau[col];
            if (pile.length === 0) {
                // Empty tableau outline
                const pos = { x: 20 + col * 90, y: 140 };
                this.ctx.strokeStyle = '#ffffff';
                this.ctx.lineWidth = 2;
                this.ctx.setLineDash([5, 5]);
                this.ctx.strokeRect(pos.x, pos.y, this.CARD_WIDTH, this.CARD_HEIGHT);
                this.ctx.setLineDash([]);
            } else {
                for (let i = 0; i < pile.length; i++) {
                    // Skip dragged cards
                    if (this.dragging && this.dragFrom &&
                        this.dragFrom.type === 'tableau' &&
                        this.dragFrom.col === col &&
                        i >= this.dragFrom.index) {
                        continue;
                    }

                    const card = pile[i];
                    const pos = this.getTableauCardPosition(col, i);
                    this.drawCard(card, pos.x, pos.y, card.faceUp);
                }
            }
        }

        // Draw dragged cards
        if (this.dragging && this.dragCards.length > 0) {
            let offsetY = 0;
            for (let card of this.dragCards) {
                this.drawCard(card,
                    this.mouseX - this.dragOffset.x,
                    this.mouseY - this.dragOffset.y + offsetY,
                    true);
                offsetY += this.TABLEAU_OFFSET;
            }
        }

        // Instructions
        this.ctx.fillStyle = '#ffff00';
        this.ctx.font = '14px Monospace';
        this.ctx.textAlign = 'left';
        this.ctx.fillText('Click stock to draw | Double-click to auto-move', 20, 590);
    }

    loop() {
        if (!this.running) return;
        this.draw();
        requestAnimationFrame(() => this.loop());
    }
}
