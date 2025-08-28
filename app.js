// Premium Corporate Word Search Game - JavaScript (Fixed Version)

class WordSearchGame {
    constructor() {
        // Corporate business words from the provided data
        this.corporateWords = [
            "SYNERGY", "BANDWIDTH", "LEVERAGE", "PARADIGM", "STAKEHOLDER", 
            "REVENUE", "STRATEGY", "INNOVATION", "SCALABLE", "DISRUPTIVE", 
            "OPTIMIZE", "ANALYTICS", "DASHBOARD", "WORKFLOW", "DELIVERABLE",
            "TOUCHPOINT", "ECOSYSTEM", "VISIBILITY", "ALIGNMENT", "NETWORKING",
            "ACQUISITION", "BENCHMARK", "HOLISTIC", "IDEATION", "BRAINSTORM"
        ];
        
        this.gridSize = 15;
        this.gameTime = 300; // 5 minutes in seconds
        this.basePointsPerWord = 100;
        this.timeMultiplier = 10;
        this.perfectBonus = 500;
        this.difficultyBonus = 50;
        
        this.grid = [];
        this.wordsPlaced = [];
        this.wordsFound = [];
        this.currentSelection = [];
        this.isSelecting = false;
        this.gameStartTime = null;
        this.timeRemaining = this.gameTime;
        this.timer = null;
        this.gameState = 'landing';
        this.isPaused = false;
        this.score = 0;
        this.soundEnabled = true;
        this.animationsEnabled = true;
        
        // Initialize when DOM is ready
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', () => this.init());
        } else {
            this.init();
        }
    }

    init() {
        console.log('Initializing Corporate Word Search Game...');
        this.createParticles();
        this.generateGrid();
        this.renderWordsList();
        this.loadSettings();
        this.updateLeaderboard();
        this.setupAudio();
        // Setup event listeners last to ensure all elements exist
        setTimeout(() => this.setupEventListeners(), 100);
        console.log('Game initialized successfully!');
    }

    setupAudio() {
        try {
            this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
        } catch (e) {
            console.log('Web Audio API not supported');
            this.audioContext = null;
        }
    }

    playSound(type) {
        if (!this.soundEnabled || !this.audioContext) return;
        
        try {
            const oscillator = this.audioContext.createOscillator();
            const gainNode = this.audioContext.createGain();
            
            oscillator.connect(gainNode);
            gainNode.connect(this.audioContext.destination);
            
            switch (type) {
                case 'select':
                    oscillator.frequency.setValueAtTime(800, this.audioContext.currentTime);
                    gainNode.gain.setValueAtTime(0.1, this.audioContext.currentTime);
                    break;
                case 'found':
                    oscillator.frequency.setValueAtTime(1200, this.audioContext.currentTime);
                    gainNode.gain.setValueAtTime(0.2, this.audioContext.currentTime);
                    break;
                case 'complete':
                    oscillator.frequency.setValueAtTime(523.25, this.audioContext.currentTime);
                    gainNode.gain.setValueAtTime(0.3, this.audioContext.currentTime);
                    break;
            }
            
            oscillator.start(this.audioContext.currentTime);
            oscillator.stop(this.audioContext.currentTime + 0.1);
        } catch (e) {
            console.log('Sound play error:', e);
        }
    }

    createParticles() {
        const container = document.getElementById('particles');
        if (!container) return;
        
        const particleCount = 80;
        
        for (let i = 0; i < particleCount; i++) {
            const particle = document.createElement('div');
            particle.className = 'particle';
            particle.style.left = Math.random() * 100 + '%';
            particle.style.top = Math.random() * 100 + '%';
            particle.style.animationDelay = Math.random() * 8 + 's';
            particle.style.animationDuration = (Math.random() * 4 + 4) + 's';
            
            const size = Math.random() * 3 + 2;
            particle.style.width = size + 'px';
            particle.style.height = size + 'px';
            
            const colors = ['rgba(79, 172, 254, 0.8)', 'rgba(156, 39, 176, 0.8)', 'rgba(255, 215, 0, 0.8)'];
            particle.style.background = colors[Math.floor(Math.random() * colors.length)];
            
            container.appendChild(particle);
        }
    }

    setupEventListeners() {
        console.log('Setting up event listeners...');
        
        // Game flow buttons with more specific selectors
        this.addEventListenerSafe('startBtn', 'click', () => {
            console.log('Start button clicked!');
            this.startGame();
        });
        
        this.addEventListenerSafe('newGameBtn', 'click', () => this.resetGame());
        this.addEventListenerSafe('pauseBtn', 'click', () => this.togglePause());
        this.addEventListenerSafe('playAgainBtn', 'click', () => this.resetGame());
        
        // Modal controls
        this.addEventListenerSafe('helpBtn', 'click', () => {
            console.log('Help button clicked!');
            this.showModal('helpModal');
        });
        
        this.addEventListenerSafe('settingsBtn', 'click', () => {
            console.log('Settings button clicked!');
            this.showModal('settingsModal');
        });
        
        this.addEventListenerSafe('leaderboardBtn', 'click', () => {
            console.log('Leaderboard button clicked!');
            this.showModal('leaderboardModal');
        });
        
        this.addEventListenerSafe('viewLeaderboardBtn', 'click', () => this.showModal('leaderboardModal'));
        
        // Modal close buttons
        this.addEventListenerSafe('closeHelp', 'click', () => this.hideModal('helpModal'));
        this.addEventListenerSafe('closeSettings', 'click', () => this.hideModal('settingsModal'));
        this.addEventListenerSafe('closeLeaderboard', 'click', () => this.hideModal('leaderboardModal'));
        
        // Settings
        this.addEventListenerSafe('soundToggle', 'click', (e) => this.toggleSetting('sound', e.target));
        this.addEventListenerSafe('animToggle', 'click', (e) => this.toggleSetting('animations', e.target));
        
        // Leaderboard
        this.addEventListenerSafe('clearLeaderboard', 'click', () => this.clearLeaderboard());
        this.addEventListenerSafe('saveScoreBtn', 'click', () => this.saveHighScore());
        
        // Close modals on background click
        document.querySelectorAll('.modal').forEach(modal => {
            modal.addEventListener('click', (e) => {
                if (e.target === modal || e.target.classList.contains('modal-backdrop')) {
                    this.hideModal(modal.id);
                }
            });
        });
        
        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                document.querySelectorAll('.modal:not(.hidden)').forEach(modal => {
                    this.hideModal(modal.id);
                });
                
                if (this.gameState === 'playing' && !this.isPaused) {
                    this.togglePause();
                }
            } else if (e.key === ' ' && this.gameState === 'playing') {
                e.preventDefault();
                this.togglePause();
            }
        });
        
        console.log('Event listeners setup complete!');
    }

    addEventListenerSafe(elementId, event, callback) {
        const element = document.getElementById(elementId);
        if (element) {
            element.addEventListener(event, callback);
            console.log(`Event listener added to ${elementId}`);
        } else {
            console.warn(`Element ${elementId} not found for event listener`);
        }
    }

    generateGrid() {
        this.grid = Array(this.gridSize).fill().map(() => Array(this.gridSize).fill(''));
        this.wordsPlaced = [];
        
        // Shuffle and select 12-15 words
        const shuffledWords = [...this.corporateWords].sort(() => Math.random() - 0.5);
        const selectedWords = shuffledWords.slice(0, 12 + Math.floor(Math.random() * 4));
        
        // Place words in grid
        selectedWords.forEach(word => {
            this.placeWordInGrid(word);
        });
        
        // Fill empty cells with random letters
        for (let row = 0; row < this.gridSize; row++) {
            for (let col = 0; col < this.gridSize; col++) {
                if (this.grid[row][col] === '') {
                    this.grid[row][col] = String.fromCharCode(65 + Math.floor(Math.random() * 26));
                }
            }
        }
        
        this.renderGrid();
    }

    placeWordInGrid(word) {
        const directions = [
            { dx: 0, dy: 1 },   // horizontal
            { dx: 1, dy: 0 },   // vertical
            { dx: 1, dy: 1 },   // diagonal down-right
            { dx: 1, dy: -1 },  // diagonal up-right
            { dx: 0, dy: -1 },  // horizontal backwards
            { dx: -1, dy: 0 },  // vertical backwards
            { dx: -1, dy: -1 }, // diagonal up-left
            { dx: -1, dy: 1 }   // diagonal down-left
        ];
        
        let placed = false;
        let attempts = 0;
        const maxAttempts = 200;
        
        while (!placed && attempts < maxAttempts) {
            const direction = directions[Math.floor(Math.random() * directions.length)];
            const startRow = Math.floor(Math.random() * this.gridSize);
            const startCol = Math.floor(Math.random() * this.gridSize);
            
            if (this.canPlaceWord(word, startRow, startCol, direction)) {
                this.placeWord(word, startRow, startCol, direction);
                placed = true;
            }
            attempts++;
        }
        
        if (!placed) {
            console.warn(`Could not place word: ${word}`);
        }
    }

    canPlaceWord(word, startRow, startCol, direction) {
        for (let i = 0; i < word.length; i++) {
            const row = startRow + (direction.dx * i);
            const col = startCol + (direction.dy * i);
            
            if (row < 0 || row >= this.gridSize || col < 0 || col >= this.gridSize) {
                return false;
            }
            
            if (this.grid[row][col] !== '' && this.grid[row][col] !== word[i]) {
                return false;
            }
        }
        return true;
    }

    placeWord(word, startRow, startCol, direction) {
        const positions = [];
        
        for (let i = 0; i < word.length; i++) {
            const row = startRow + (direction.dx * i);
            const col = startCol + (direction.dy * i);
            this.grid[row][col] = word[i];
            positions.push({ row, col });
        }
        
        this.wordsPlaced.push({
            word,
            positions,
            found: false
        });
    }

    renderGrid() {
        const gridElement = document.getElementById('gameGrid');
        if (!gridElement) return;
        
        gridElement.innerHTML = '';
        
        for (let row = 0; row < this.gridSize; row++) {
            for (let col = 0; col < this.gridSize; col++) {
                const cell = document.createElement('div');
                cell.className = 'grid-cell';
                cell.textContent = this.grid[row][col];
                cell.dataset.row = row;
                cell.dataset.col = col;
                
                // Add interaction events
                cell.addEventListener('mousedown', (e) => this.startSelection(e));
                cell.addEventListener('mouseenter', (e) => this.continueSelection(e));
                cell.addEventListener('mouseup', (e) => this.endSelection(e));
                cell.addEventListener('touchstart', (e) => this.startSelection(e));
                cell.addEventListener('touchmove', (e) => this.handleTouchMove(e));
                cell.addEventListener('touchend', (e) => this.endSelection(e));
                
                gridElement.appendChild(cell);
            }
        }
    }

    renderWordsList() {
        const wordsListElement = document.getElementById('wordsList');
        if (!wordsListElement) return;
        
        wordsListElement.innerHTML = '';
        
        this.wordsPlaced.forEach(wordData => {
            const wordItem = document.createElement('div');
            wordItem.className = 'word-item';
            wordItem.innerHTML = `
                <span>${wordData.word}</span>
                <span class="word-checkmark">✓</span>
            `;
            wordsListElement.appendChild(wordItem);
        });
    }

    startSelection(e) {
        if (this.gameState !== 'playing' || this.isPaused) return;
        
        e.preventDefault();
        this.isSelecting = true;
        this.currentSelection = [];
        
        const cell = e.target.closest('.grid-cell');
        if (cell) {
            this.addToSelection(cell);
            this.playSound('select');
        }
        
        document.addEventListener('mouseup', () => this.endSelection(), { once: true });
    }

    continueSelection(e) {
        if (!this.isSelecting) return;
        
        const cell = e.target.closest('.grid-cell');
        if (cell && !this.currentSelection.find(c => c.element === cell)) {
            if (this.isValidLineSelection(cell)) {
                this.addToSelection(cell);
            }
        }
    }

    isValidLineSelection(newCell) {
        if (this.currentSelection.length < 2) return true;
        
        const newRow = parseInt(newCell.dataset.row);
        const newCol = parseInt(newCell.dataset.col);
        const firstCell = this.currentSelection[0];
        const secondCell = this.currentSelection[1];
        
        const dx = secondCell.col - firstCell.col;
        const dy = secondCell.row - firstCell.row;
        
        const dirX = dx === 0 ? 0 : dx / Math.abs(dx);
        const dirY = dy === 0 ? 0 : dy / Math.abs(dy);
        
        const expectedRow = firstCell.row + dirY * this.currentSelection.length;
        const expectedCol = firstCell.col + dirX * this.currentSelection.length;
        
        return newRow === expectedRow && newCol === expectedCol;
    }

    handleTouchMove(e) {
        if (!this.isSelecting) return;
        
        e.preventDefault();
        const touch = e.touches[0];
        const element = document.elementFromPoint(touch.clientX, touch.clientY);
        const cell = element?.closest('.grid-cell');
        
        if (cell && !this.currentSelection.find(c => c.element === cell)) {
            if (this.isValidLineSelection(cell)) {
                this.addToSelection(cell);
            }
        }
    }

    addToSelection(cell) {
        const row = parseInt(cell.dataset.row);
        const col = parseInt(cell.dataset.col);
        
        this.currentSelection.push({
            element: cell,
            row,
            col,
            letter: cell.textContent
        });
        
        cell.classList.add('selected');
        this.drawSelectionLine();
    }

    drawSelectionLine() {
        if (this.currentSelection.length < 2) return;
        
        const overlay = document.getElementById('selectionOverlay');
        if (!overlay) return;
        
        const existingLines = overlay.querySelectorAll('.selection-line');
        existingLines.forEach(line => line.remove());
        
        const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
        line.classList.add('selection-line');
        
        const first = this.currentSelection[0];
        const last = this.currentSelection[this.currentSelection.length - 1];
        
        const firstRect = first.element.getBoundingClientRect();
        const lastRect = last.element.getBoundingClientRect();
        const containerRect = overlay.getBoundingClientRect();
        
        const x1 = firstRect.left + firstRect.width / 2 - containerRect.left;
        const y1 = firstRect.top + firstRect.height / 2 - containerRect.top;
        const x2 = lastRect.left + lastRect.width / 2 - containerRect.left;
        const y2 = lastRect.top + lastRect.height / 2 - containerRect.top;
        
        line.setAttribute('x1', x1);
        line.setAttribute('y1', y1);
        line.setAttribute('x2', x2);
        line.setAttribute('y2', y2);
        
        overlay.appendChild(line);
    }

    endSelection() {
        if (!this.isSelecting) return;
        
        this.isSelecting = false;
        
        const selectedWord = this.currentSelection.map(cell => cell.letter).join('');
        const reverseWord = selectedWord.split('').reverse().join('');
        
        let foundWord = null;
        
        for (let wordData of this.wordsPlaced) {
            if (!wordData.found && (wordData.word === selectedWord || wordData.word === reverseWord)) {
                if (this.isValidSelection(wordData)) {
                    foundWord = wordData;
                    break;
                }
            }
        }
        
        if (foundWord) {
            this.markWordAsFound(foundWord);
        } else {
            this.clearSelection();
        }
    }

    isValidSelection(wordData) {
        if (this.currentSelection.length !== wordData.word.length) return false;
        
        const positions = wordData.positions;
        const selectedPositions = this.currentSelection.map(cell => ({ row: cell.row, col: cell.col }));
        
        // Check forward match
        let forwardMatch = true;
        for (let i = 0; i < positions.length; i++) {
            if (positions[i].row !== selectedPositions[i].row || positions[i].col !== selectedPositions[i].col) {
                forwardMatch = false;
                break;
            }
        }
        
        // Check backward match
        let backwardMatch = true;
        for (let i = 0; i < positions.length; i++) {
            const backwardIndex = positions.length - 1 - i;
            if (positions[i].row !== selectedPositions[backwardIndex].row || 
                positions[i].col !== selectedPositions[backwardIndex].col) {
                backwardMatch = false;
                break;
            }
        }
        
        return forwardMatch || backwardMatch;
    }

    markWordAsFound(wordData) {
        console.log('Word found:', wordData.word);
        
        wordData.found = true;
        this.wordsFound.push(wordData.word);
        
        // Mark cells as found
        this.currentSelection.forEach((cell, index) => {
            setTimeout(() => {
                cell.element.classList.remove('selected');
                cell.element.classList.add('found');
            }, index * 50);
        });
        
        // Update word list
        const wordItems = document.querySelectorAll('.word-item');
        wordItems.forEach(item => {
            const wordText = item.querySelector('span:first-child').textContent;
            if (wordText === wordData.word) {
                item.classList.add('found');
            }
        });
        
        // Clear selection
        this.clearSelectionLine();
        
        // Update score and counters
        this.score += this.basePointsPerWord;
        console.log('New score:', this.score);
        
        this.updateScore();
        this.updateWordsFound();
        this.updateProgressBar();
        
        // Play effects
        this.playSound('found');
        this.playFoundWordAnimation();
        
        // Check if game complete
        if (this.wordsFound.length === this.wordsPlaced.length) {
            setTimeout(() => this.completeGame(true), 500);
        }
    }

    updateScore() {
        const scoreElement = document.getElementById('score');
        if (scoreElement) {
            scoreElement.textContent = this.score.toLocaleString();
            console.log('Score updated to:', this.score);
        } else {
            console.warn('Score element not found');
        }
    }

    updateWordsFound() {
        const wordsFoundElement = document.getElementById('wordsFound');
        if (wordsFoundElement) {
            const count = `${this.wordsFound.length}/${this.wordsPlaced.length}`;
            wordsFoundElement.textContent = count;
            console.log('Words found updated to:', count);
        } else {
            console.warn('Words found element not found');
        }
    }

    updateProgressBar() {
        const progressFill = document.getElementById('progressFill');
        if (progressFill) {
            const percentage = (this.wordsFound.length / this.wordsPlaced.length) * 100;
            progressFill.style.width = percentage + '%';
        }
    }

    clearSelection() {
        this.currentSelection.forEach(cell => {
            cell.element.classList.remove('selected');
        });
        this.currentSelection = [];
        this.clearSelectionLine();
    }

    clearSelectionLine() {
        const overlay = document.getElementById('selectionOverlay');
        if (!overlay) return;
        
        const existingLines = overlay.querySelectorAll('.selection-line');
        existingLines.forEach(line => line.remove());
    }

    playFoundWordAnimation() {
        const gameGrid = document.getElementById('gameGrid');
        if (gameGrid) {
            gameGrid.style.animation = 'none';
            setTimeout(() => {
                gameGrid.style.animation = 'foundPulse 0.6s ease-out';
            }, 10);
        }
        
        this.createWordFoundBurst();
    }

    createWordFoundBurst() {
        const container = document.getElementById('confettiContainer');
        if (!container) return;
        
        const colors = ['#4facfe', '#00f2fe', '#9c27b0', '#ffd700'];
        
        for (let i = 0; i < 20; i++) {
            const burst = document.createElement('div');
            burst.className = 'burst-particle';
            burst.style.cssText = `
                position: absolute;
                width: 4px;
                height: 4px;
                background-color: ${colors[Math.floor(Math.random() * colors.length)]};
                border-radius: 50%;
                left: 50%;
                top: 50%;
                transform: translate(-50%, -50%) rotate(${i * 18}deg) translateY(-50px);
                animation: burstOut 0.6s ease-out forwards;
            `;
            
            container.appendChild(burst);
            
            setTimeout(() => {
                if (burst.parentNode) {
                    burst.parentNode.removeChild(burst);
                }
            }, 600);
        }
    }

    startGame() {
        console.log('Starting game...');
        this.gameState = 'playing';
        this.gameStartTime = Date.now();
        this.timeRemaining = this.gameTime;
        this.wordsFound = [];
        this.score = 0;
        
        this.showScreen('gameScreen');
        this.startTimer();
        this.updateScore();
        this.updateWordsFound();
        this.updateProgressBar();
        
        // Reset states
        document.querySelectorAll('.word-item').forEach(item => {
            item.classList.remove('found');
        });
        
        document.querySelectorAll('.grid-cell').forEach(cell => {
            cell.classList.remove('found', 'selected');
        });
        
        this.wordsPlaced.forEach(word => word.found = false);
        
        this.renderWordsList();
        
        console.log('Game started successfully!');
    }

    resetGame() {
        console.log('Resetting game...');
        this.stopTimer();
        this.generateGrid();
        this.showScreen('landingScreen');
        this.gameState = 'landing';
        this.score = 0;
        this.wordsFound = [];
        this.isPaused = false;
        
        const pauseBtn = document.getElementById('pauseBtn');
        if (pauseBtn) {
            pauseBtn.innerHTML = `
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <rect x="6" y="4" width="4" height="16"></rect>
                    <rect x="14" y="4" width="4" height="16"></rect>
                </svg>
                PAUSE
            `;
        }
    }

    togglePause() {
        if (this.gameState !== 'playing') return;
        
        this.isPaused = !this.isPaused;
        const pauseBtn = document.getElementById('pauseBtn');
        
        if (this.isPaused) {
            this.stopTimer();
            if (pauseBtn) {
                pauseBtn.innerHTML = `
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <polygon points="5 3 19 12 5 21 5 3"></polygon>
                    </svg>
                    RESUME
                `;
            }
        } else {
            this.startTimer();
            if (pauseBtn) {
                pauseBtn.innerHTML = `
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <rect x="6" y="4" width="4" height="16"></rect>
                        <rect x="14" y="4" width="4" height="16"></rect>
                    </svg>
                    PAUSE
                `;
            }
        }
    }

    startTimer() {
        this.timer = setInterval(() => {
            this.timeRemaining--;
            this.updateTimer();
            
            if (this.timeRemaining <= 0) {
                this.completeGame(false);
            }
        }, 1000);
    }

    stopTimer() {
        if (this.timer) {
            clearInterval(this.timer);
            this.timer = null;
        }
    }

    updateTimer() {
        const minutes = Math.floor(this.timeRemaining / 60);
        const seconds = this.timeRemaining % 60;
        const timeString = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
        
        const timerElement = document.getElementById('timer');
        if (timerElement) {
            timerElement.textContent = timeString;
            
            if (this.timeRemaining <= 60) {
                timerElement.classList.add('warning');
            } else {
                timerElement.classList.remove('warning');
            }
        }
    }

    completeGame(allWordsFound) {
        this.gameState = 'complete';
        this.stopTimer();
        
        let finalScore = this.score;
        
        if (this.timeRemaining > 0) {
            finalScore += this.timeRemaining * this.timeMultiplier;
        }
        
        if (allWordsFound) {
            finalScore += this.perfectBonus;
            this.createConfetti();
            this.playSound('complete');
        }
        
        this.score = finalScore;
        
        const gameTimeUsed = this.gameTime - this.timeRemaining;
        const minutes = Math.floor(gameTimeUsed / 60);
        const seconds = gameTimeUsed % 60;
        const timeString = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
        
        // Update completion screen
        this.updateElementContent('completeTitle', allWordsFound ? 'PERFECT EXECUTIVE ACHIEVEMENT!' : 'EXECUTIVE CHALLENGE COMPLETE!');
        this.updateElementContent('finalScore', this.score.toLocaleString());
        this.updateElementContent('timeUsed', timeString);
        this.updateElementContent('finalWordsFound', `${this.wordsFound.length}/${this.wordsPlaced.length}`);
        
        // Check for high score
        const highScoreInput = document.getElementById('highScoreInput');
        if (this.isHighScore(this.score)) {
            highScoreInput?.classList.remove('hidden');
        } else {
            highScoreInput?.classList.add('hidden');
        }
        
        this.showScreen('gameCompleteScreen');
    }

    updateElementContent(elementId, content) {
        const element = document.getElementById(elementId);
        if (element) {
            element.textContent = content;
        }
    }

    createConfetti() {
        const container = document.getElementById('confettiContainer');
        if (!container) return;
        
        const colors = ['#4facfe', '#00f2fe', '#9c27b0', '#ffd700', '#667eea', '#764ba2'];
        
        for (let i = 0; i < 150; i++) {
            const confetti = document.createElement('div');
            confetti.className = 'confetti-piece';
            confetti.style.cssText = `
                position: absolute;
                width: 10px;
                height: 10px;
                background-color: ${colors[Math.floor(Math.random() * colors.length)]};
                border-radius: 2px;
                left: ${Math.random() * 100}%;
                animation: confettiFall ${Math.random() * 3 + 3}s linear forwards;
                animation-delay: ${Math.random() * 3}s;
            `;
            
            container.appendChild(confetti);
            
            setTimeout(() => {
                if (confetti.parentNode) {
                    confetti.parentNode.removeChild(confetti);
                }
            }, 8000);
        }
    }

    isHighScore(score) {
        const leaderboard = this.getLeaderboard();
        return leaderboard.length < 10 || score > leaderboard[leaderboard.length - 1].score;
    }

    saveHighScore() {
        const playerName = document.getElementById('playerName')?.value.trim();
        if (!playerName) {
            alert('Please enter your name!');
            return;
        }
        
        const leaderboard = this.getLeaderboard();
        const newEntry = {
            name: playerName,
            score: this.score,
            words: this.wordsFound.length,
            total: this.wordsPlaced.length,
            time: this.gameTime - this.timeRemaining,
            date: Date.now()
        };
        
        leaderboard.push(newEntry);
        leaderboard.sort((a, b) => b.score - a.score);
        leaderboard.splice(10);
        
        localStorage.setItem('corporateWordSearchLeaderboard', JSON.stringify(leaderboard));
        
        const highScoreInput = document.getElementById('highScoreInput');
        const playerNameInput = document.getElementById('playerName');
        
        highScoreInput?.classList.add('hidden');
        if (playerNameInput) playerNameInput.value = '';
        
        this.updateLeaderboard();
    }

    getLeaderboard() {
        const stored = localStorage.getItem('corporateWordSearchLeaderboard');
        return stored ? JSON.parse(stored) : [];
    }

    updateLeaderboard() {
        const leaderboard = this.getLeaderboard();
        const tableElement = document.getElementById('leaderboardTable');
        
        if (!tableElement) return;
        
        if (leaderboard.length === 0) {
            tableElement.innerHTML = '<p style="text-align: center; opacity: 0.7; padding: 2rem;">No executive scores yet. Be the first to conquer the corporate word search!</p>';
            return;
        }
        
        let html = `
            <div class="leaderboard-header">
                <div>Rank</div>
                <div>Executive</div>
                <div>Score</div>
                <div>Words</div>
                <div>Time</div>
            </div>
        `;
        
        leaderboard.forEach((entry, index) => {
            const minutes = Math.floor(entry.time / 60);
            const seconds = entry.time % 60;
            const timeString = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
            
            html += `
                <div class="leaderboard-row">
                    <div class="leaderboard-rank">#${index + 1}</div>
                    <div class="leaderboard-name">${entry.name}</div>
                    <div class="leaderboard-score">${entry.score.toLocaleString()}</div>
                    <div class="leaderboard-words">${entry.words || 0}/${entry.total || 12}</div>
                    <div class="leaderboard-time">${timeString}</div>
                </div>
            `;
        });
        
        tableElement.innerHTML = html;
    }

    clearLeaderboard() {
        if (confirm('Are you sure you want to clear the executive leaderboard?')) {
            localStorage.removeItem('corporateWordSearchLeaderboard');
            this.updateLeaderboard();
        }
    }

    showScreen(screenId) {
        console.log('Showing screen:', screenId);
        
        document.querySelectorAll('.landing-screen, .game-screen, .game-complete-screen').forEach(screen => {
            screen.classList.add('hidden');
        });
        
        const targetScreen = document.getElementById(screenId);
        if (targetScreen) {
            targetScreen.classList.remove('hidden');
            console.log('Screen shown successfully:', screenId);
        } else {
            console.error('Screen not found:', screenId);
        }
    }

    showModal(modalId) {
        console.log('Showing modal:', modalId);
        const modal = document.getElementById(modalId);
        if (modal) {
            modal.classList.remove('hidden');
            console.log('Modal shown:', modalId);
            
            setTimeout(() => {
                const focusable = modal.querySelector('button, input, [tabindex]');
                if (focusable) focusable.focus();
            }, 100);
        } else {
            console.error('Modal not found:', modalId);
        }
    }

    hideModal(modalId) {
        const modal = document.getElementById(modalId);
        if (modal) {
            modal.classList.add('hidden');
        }
    }

    toggleSetting(setting, button) {
        const currentValue = button.textContent === 'ON';
        const newValue = !currentValue;
        
        button.textContent = newValue ? 'ON' : 'OFF';
        localStorage.setItem(`corporateWordSearch_${setting}`, newValue);
        
        if (setting === 'sound') {
            this.soundEnabled = newValue;
        } else if (setting === 'animations') {
            this.animationsEnabled = newValue;
            if (!newValue) {
                document.body.style.setProperty('--duration-fast', '0s');
                document.body.style.setProperty('--duration-normal', '0s');
                document.body.style.setProperty('--duration-slow', '0s');
            } else {
                document.body.style.removeProperty('--duration-fast');
                document.body.style.removeProperty('--duration-normal');
                document.body.style.removeProperty('--duration-slow');
            }
        }
    }

    loadSettings() {
        const sound = localStorage.getItem('corporateWordSearch_sound') !== 'false';
        const animations = localStorage.getItem('corporateWordSearch_animations') !== 'false';
        
        this.soundEnabled = sound;
        this.animationsEnabled = animations;
        
        const soundToggle = document.getElementById('soundToggle');
        const animToggle = document.getElementById('animToggle');
        
        if (soundToggle) soundToggle.textContent = sound ? 'ON' : 'OFF';
        if (animToggle) animToggle.textContent = animations ? 'ON' : 'OFF';
        
        if (!animations) {
            document.body.style.setProperty('--duration-fast', '0s');
            document.body.style.setProperty('--duration-normal', '0s');
            document.body.style.setProperty('--duration-slow', '0s');
        }
    }
}

// Initialize the game
console.log('Script loaded, initializing game...');
window.corporateWordSearch = new WordSearchGame();

// Prevent context menu and text selection on grid
document.addEventListener('contextmenu', (e) => {
    if (e.target.closest('.grid-cell')) {
        e.preventDefault();
    }
});

document.addEventListener('selectstart', (e) => {
    if (e.target.closest('.grid-cell')) {
        e.preventDefault();
    }
});

// Add CSS animations
const style = document.createElement('style');
style.textContent = `
@keyframes burstOut {
    0% { transform: translate(-50%, -50%) rotate(0deg) translateY(0); opacity: 1; }
    100% { transform: translate(-50%, -50%) rotate(360deg) translateY(-100px); opacity: 0; }
}

@keyframes foundPulse {
    0% { transform: scale(1); }
    50% { transform: scale(1.02); }
    100% { transform: scale(1); }
}

@keyframes confettiFall {
    0% {
        opacity: 1;
        transform: translateY(-100vh) rotateZ(0deg);
    }
    100% {
        opacity: 0;
        transform: translateY(100vh) rotateZ(1080deg);
    }
}
`;
document.head.appendChild(style);