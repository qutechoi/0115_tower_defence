import { Game } from './game.js';
import { UI } from './ui.js';

window.onload = () => {
    console.log('Game loading...'); // Debug log

    const canvas = document.getElementById('gameCanvas');
    const ctx = canvas.getContext('2d');

    // Resize canvas to fill screen
    function resize() {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
        if (game) game.resize(canvas.width, canvas.height);
    }
    window.addEventListener('resize', resize);

    const game = new Game(ctx);
    resize(); // Call once after game init
    const ui = new UI(game);

    console.log('Game initialized successfully'); // Debug log
    console.log('Initial money:', game.money);
    console.log('Initial wave:', game.wave);

    function loop() {
        game.update();
        game.draw();
        ui.update();
        requestAnimationFrame(loop);
    }

    loop();
};
