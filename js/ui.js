export class UI {
    constructor(game) {
        this.game = game;
        this.waveDisplay = document.getElementById('wave-display');
        this.livesDisplay = document.getElementById('lives-display');
        this.moneyDisplay = document.getElementById('money-display');
        this.startBtn = document.getElementById('start-wave-btn');
        this.upgradeBtn = document.getElementById('upgrade-btn');
        this.selectionPanel = document.getElementById('selection-panel');
        this.upgradeCost = document.getElementById('upgrade-cost');
        this.speedBtns = document.querySelectorAll('.speed-btn');

        this.setupListeners();
    }

    setupListeners() {
        this.startBtn.addEventListener('click', () => {
            console.log('START WAVE button clicked'); // Debug log
            console.log('Wave in progress:', this.game.waveInProgress);
            this.game.startNextWave();
            this.startBtn.style.display = 'none'; // Hide until wave over
        });

        // Global functions for HTML onclick attributes
        window.selectTower = (type) => {
            this.game.selectTowerToBuild(type);

            // Visual feedback
            document.querySelectorAll('.tower-card').forEach(c => c.classList.remove('selected'));
            document.querySelector(`.tower-card[data-type="${type}"]`).classList.add('selected');
        };

        this.upgradeBtn.addEventListener('click', () => {
            if (this.game.selectedTower) {
                this.game.upgradeTower();
                this.updateSelectionPanel();
            }
        });

        // Speed control buttons
        this.speedBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                const speed = parseInt(btn.dataset.speed);
                this.game.setGameSpeed(speed);

                // Update active state
                this.speedBtns.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
            });
        });
    }

    update() {
        this.waveDisplay.innerText = this.game.wave;
        this.livesDisplay.innerText = this.game.lives;
        this.moneyDisplay.innerText = this.game.money;

        if (!this.game.waveInProgress && this.startBtn.style.display === 'none') {
            this.startBtn.style.display = 'block';
            this.startBtn.innerText = 'NEXT WAVE';
        }

        this.updateSelectionPanel();
    }

    updateSelectionPanel() {
        if (this.game.selectedTower) {
            this.selectionPanel.classList.remove('hidden');
            const tower = this.game.selectedTower;
            const cost = Math.floor(100 * Math.pow(1.5, tower.level));

            this.upgradeCost.innerText = cost;

            if (tower.level >= 5) {
                this.upgradeBtn.disabled = true;
                this.upgradeBtn.innerText = "MAX LEVEL";
            } else {
                this.upgradeBtn.disabled = this.game.money < cost;
                this.upgradeBtn.innerText = `UPGRADE ($${cost})`;
            }

            document.getElementById('unit-info').innerHTML = `
                ${tower.type.toUpperCase()} LVL ${tower.level}<br>
                DMG: ${tower.damage.toFixed(1)}<br>
                RNG: ${tower.range.toFixed(1)}
            `;

        } else {
            this.selectionPanel.classList.add('hidden');
        }
    }
}
