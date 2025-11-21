// Navigation functionality - SIMPLIFIED VERSION
console.log('Script loaded!');

document.addEventListener('DOMContentLoaded', function() {
    console.log('DOM loaded - setting up navigation');
    
    // Get elements
    const sections = document.querySelectorAll('.section');
    const navLinks = document.querySelectorAll('.nav-link');
    const allLinks = document.querySelectorAll('a[href^="#"]');
    
    console.log('Found ' + sections.length + ' sections');
    console.log('Found ' + navLinks.length + ' nav links');
    
    // Function to show a section
    function showSection(sectionId) {
        console.log('Showing section: ' + sectionId);
        
        // Hide all sections
        sections.forEach(function(section) {
            section.style.display = 'none';
            section.classList.remove('active');
        });
        
        // Show target section
        const target = document.getElementById(sectionId);
        if (target) {
            target.style.display = 'block';
            target.classList.add('active');
            window.scrollTo(0, 0);
            console.log('Successfully showed: ' + sectionId);
            
            // Resume audio context when game section is shown (try to resume on interaction)
            if (sectionId === 'game' && game && game.audioContext) {
                // Add click handler to game board to resume audio on first interaction
                const gameBoard = document.getElementById('gameBoard');
                if (gameBoard && !gameBoard.dataset.audioListenerAdded) {
                    gameBoard.dataset.audioListenerAdded = 'true';
                    gameBoard.addEventListener('click', function() {
                        game.resumeAudioContext();
                    }, { once: true });
                }
            }
        } else {
            console.error('Could not find section: ' + sectionId);
        }
        
        // Update active nav link
        navLinks.forEach(function(link) {
            link.classList.remove('active');
            if (link.getAttribute('href') === '#' + sectionId) {
                link.classList.add('active');
            }
        });
    }
    
    // Add click handlers to ALL links with #
    allLinks.forEach(function(link) {
        link.addEventListener('click', function(e) {
            const href = this.getAttribute('href');
            if (href && href.length > 1 && href.startsWith('#')) {
                e.preventDefault();
                const sectionId = href.substring(1);
                console.log('Link clicked: ' + sectionId);
                showSection(sectionId);
            }
        });
    });
    
    // Hamburger menu
    const hamburger = document.getElementById('hamburger');
    const navMenu = document.getElementById('nav-menu');
    if (hamburger) {
        hamburger.addEventListener('click', function() {
            hamburger.classList.toggle('active');
            navMenu.classList.toggle('active');
        });
    }
    
    // Show home section on load
    showSection('home');
    console.log('Navigation setup complete!');
});

// Resume download
function downloadResume() {
    // Create a link to download the PDF resume file
    const a = document.createElement('a');
    a.href = 'Ethan Nady Resume.pdf';
    a.download = 'Ethan Nady Resume.pdf';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
}

// Memory Card Game
class MemoryGame {
    constructor() {
        this.cards = [];
        this.flippedCards = [];
        this.matches = 0;
        this.moves = 0;
        this.gameStarted = false;
        this.startTime = null;
        this.timerInterval = null;
        this.symbols = ['🎯', '🚀', '💡', '🎨', '🎵', '📚', '🏃', '✈️'];
        this.init();
        
        // Create audio context for game sounds
        this.audioContext = null;
        this.audioReady = false;
        try {
            this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
            console.log('Audio context created, state:', this.audioContext.state);
        } catch (e) {
            console.log('Audio not supported:', e);
        }
    }

    init() {
        this.createCards();
        this.renderCards();
        this.updateStats();
        // Try to resume audio context on initialization
        this.resumeAudioContext();
    }
    
    async resumeAudioContext() {
        if (!this.audioContext) {
            console.log('No audio context available');
            return false;
        }
        
        if (this.audioReady) {
            return true;
        }
        
        try {
            if (this.audioContext.state === 'suspended') {
                await this.audioContext.resume();
            }
            this.audioReady = true;
            console.log('Audio context ready, state:', this.audioContext.state);
            return true;
        } catch (e) {
            console.log('Could not resume audio context:', e);
            return false;
        }
    }
    
    async playSound(type) {
        if (!this.audioContext) {
            return;
        }
        
        // Ensure audio context is ready
        const ready = await this.resumeAudioContext();
        if (!ready) {
            return;
        }
        
        try {
            const oscillator = this.audioContext.createOscillator();
            const gainNode = this.audioContext.createGain();
            
            oscillator.connect(gainNode);
            gainNode.connect(this.audioContext.destination);
            
            let frequency = 440;
            let duration = 200;
            
            switch(type) {
                case 'flip':
                    frequency = 600;
                    duration = 100;
                    oscillator.type = 'sine';
                    break;
                case 'match':
                    frequency = 800;
                    duration = 300;
                    oscillator.type = 'sine';
                    break;
                case 'wrong':
                    frequency = 200;
                    duration = 250;
                    oscillator.type = 'sawtooth';
                    break;
            }
            
            oscillator.frequency.value = frequency;
            gainNode.gain.setValueAtTime(0.2, this.audioContext.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + duration / 1000);
            
            oscillator.start(this.audioContext.currentTime);
            oscillator.stop(this.audioContext.currentTime + duration / 1000);
        } catch (e) {
            console.log('Error playing sound:', e);
        }
    }

    createCards() {
        this.cards = [];
        const pairs = this.symbols;
        pairs.forEach(function(symbol) {
            this.cards.push({ symbol: symbol, flipped: false, matched: false });
            this.cards.push({ symbol: symbol, flipped: false, matched: false });
        }.bind(this));
        this.cards = this.shuffleArray(this.cards);
    }

    shuffleArray(array) {
        const shuffled = array.slice();
        for (let i = shuffled.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            const temp = shuffled[i];
            shuffled[i] = shuffled[j];
            shuffled[j] = temp;
        }
        return shuffled;
    }

    renderCards() {
        const gameBoard = document.getElementById('gameBoard');
        if (!gameBoard) return;
        
        gameBoard.innerHTML = '';
        this.cards.forEach(function(card, index) {
            const cardElement = document.createElement('div');
            cardElement.className = 'game-card';
            cardElement.dataset.index = index;
            
            if (card.flipped || card.matched) {
                cardElement.textContent = card.symbol;
                cardElement.classList.add('flipped');
            }
            if (card.matched) {
                cardElement.classList.add('matched');
            }
            
            cardElement.addEventListener('click', function() {
                this.flipCard(index);
            }.bind(this));
            gameBoard.appendChild(cardElement);
        }.bind(this));
    }

    async flipCard(index) {
        const card = this.cards[index];
        if (card.flipped || card.matched || this.flippedCards.length >= 2) return;

        // Resume audio context on first interaction (before starting game)
        if (!this.audioReady) {
            await this.resumeAudioContext();
        }

        if (!this.gameStarted) {
            this.startGame();
        }

        // Play flip sound
        this.playSound('flip');

        card.flipped = true;
        this.flippedCards.push(index);
        this.moves++;
        this.updateStats();
        this.renderCards();

        if (this.flippedCards.length === 2) {
            setTimeout(function() { this.checkMatch(); }.bind(this), 1000);
        }
    }

    checkMatch() {
        const index1 = this.flippedCards[0];
        const index2 = this.flippedCards[1];
        const card1 = this.cards[index1];
        const card2 = this.cards[index2];

        if (card1.symbol === card2.symbol) {
            // Play match sound
            this.playSound('match');
            card1.matched = true;
            card2.matched = true;
            this.matches++;
            if (this.matches === this.cards.length / 2) {
                this.endGame();
            }
        } else {
            // Play wrong sound
            this.playSound('wrong');
            card1.flipped = false;
            card2.flipped = false;
        }

        this.flippedCards = [];
        this.renderCards();
    }

    startGame() {
        this.gameStarted = true;
        this.startTime = Date.now();
        this.timerInterval = setInterval(function() { this.updateTimer(); }.bind(this), 1000);
    }

    updateTimer() {
        if (this.startTime) {
            const elapsed = Math.floor((Date.now() - this.startTime) / 1000);
            const minutes = Math.floor(elapsed / 60);
            const seconds = elapsed % 60;
            const timerEl = document.getElementById('timer');
            if (timerEl) {
                timerEl.textContent = 
                    (minutes < 10 ? '0' : '') + minutes + ':' + 
                    (seconds < 10 ? '0' : '') + seconds;
            }
        }
    }

    endGame() {
        clearInterval(this.timerInterval);
        const elapsed = Math.floor((Date.now() - this.startTime) / 1000);
        const minutes = Math.floor(elapsed / 60);
        const seconds = elapsed % 60;
        
        // Play victory sound
        this.playVictorySound();
        
        // Add celebration effect
        this.celebrateWin();
        
        setTimeout(function() {
            alert('🎉 Congratulations! 🎉\n\nYou completed the game in ' + minutes + ':' + 
                  (seconds < 10 ? '0' : '') + seconds + ' with ' + this.moves + ' moves!\n\nAmazing job!');
        }.bind(this), 500);
    }
    
    celebrateWin() {
        const gameBoard = document.getElementById('gameBoard');
        if (!gameBoard) return;
        
        // Add confetti effect class
        gameBoard.classList.add('celebration');
        
        // Add floating confetti
        for (let i = 0; i < 50; i++) {
            setTimeout(function() {
                const confetti = document.createElement('div');
                confetti.className = 'confetti';
                confetti.textContent = ['🎉', '🎊', '⭐', '🎈', '🎁', '🏆'][Math.floor(Math.random() * 6)];
                confetti.style.left = Math.random() * 100 + '%';
                confetti.style.animationDuration = (Math.random() * 3 + 2) + 's';
                confetti.style.fontSize = (Math.random() * 20 + 15) + 'px';
                gameBoard.appendChild(confetti);
                
                // Remove confetti after animation
                setTimeout(function() {
                    confetti.remove();
                }, 5000);
            }.bind(this), i * 50);
        }
    }
    
    async playVictorySound() {
        if (!this.audioContext) return;
        
        // Ensure audio context is ready
        const ready = await this.resumeAudioContext();
        if (!ready) {
            return;
        }
        
        const notes = [
            { frequency: 523.25, duration: 200 }, // C
            { frequency: 659.25, duration: 200 }, // E
            { frequency: 783.99, duration: 200 }, // G
            { frequency: 1046.50, duration: 600 } // C (high)
        ];
        
        notes.forEach(function(note, index) {
            setTimeout(function() {
                try {
                    const oscillator = this.audioContext.createOscillator();
                    const gainNode = this.audioContext.createGain();
                    
                    oscillator.connect(gainNode);
                    gainNode.connect(this.audioContext.destination);
                    
                    oscillator.frequency.value = note.frequency;
                    oscillator.type = 'sine';
                    
                    gainNode.gain.setValueAtTime(0.3, this.audioContext.currentTime);
                    gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + note.duration / 1000);
                    
                    oscillator.start(this.audioContext.currentTime);
                    oscillator.stop(this.audioContext.currentTime + note.duration / 1000);
                } catch (e) {
                    console.log('Error playing victory sound:', e);
                }
            }.bind(this), index * 250);
        }.bind(this));
    }

    updateStats() {
        const movesEl = document.getElementById('moves');
        const matchesEl = document.getElementById('matches');
        if (movesEl) movesEl.textContent = this.moves;
        if (matchesEl) matchesEl.textContent = this.matches;
    }

    reset() {
        this.matches = 0;
        this.moves = 0;
        this.gameStarted = false;
        this.startTime = null;
        this.flippedCards = [];
        if (this.timerInterval) clearInterval(this.timerInterval);
        const timerEl = document.getElementById('timer');
        if (timerEl) timerEl.textContent = '00:00';
        this.createCards();
        this.renderCards();
        this.updateStats();
    }
}

let game;
setTimeout(function() {
    game = new MemoryGame();
}, 1000);

function startNewGame() {
    if (game) game.reset();
}

function resetGame() {
    if (game) game.reset();
}

// Hobbies tab functionality
document.addEventListener('DOMContentLoaded', function() {
    const tabButtons = document.querySelectorAll('.tab-btn');
    const hobbyCategories = document.querySelectorAll('.hobby-category');
    
    tabButtons.forEach(function(button) {
        button.addEventListener('click', function() {
            const category = this.getAttribute('data-category');
            
            tabButtons.forEach(function(btn) { btn.classList.remove('active'); });
            hobbyCategories.forEach(function(cat) { cat.classList.remove('active'); });
            
            this.classList.add('active');
            const targetCategory = document.getElementById(category);
            if (targetCategory) {
                targetCategory.classList.add('active');
            }
        });
    });
});

console.log('All scripts loaded successfully!');
