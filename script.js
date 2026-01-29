// 游戏常量
const BOARD_SIZE = 8;
const BLACK = 1;
const WHITE = 2;
const EMPTY = 0;

// 游戏状态
let board = [];
let currentPlayer = BLACK;
let gameOver = false;
let gameMode = 'pvp'; // 'pvp', 'pve-easy', 'pve-hard'
let aiPlayer = WHITE;
let isAiThinking = false;

// 方向数组（8个方向）
const directions = [
    [-1, -1], [-1, 0], [-1, 1],
    [0, -1],           [0, 1],
    [1, -1],  [1, 0],  [1, 1]
];

// 开始游戏
function startGame(mode) {
    gameMode = mode;
    document.getElementById('mode-selector').style.display = 'none';
    document.getElementById('game-container').style.display = 'block';
    
    // 更新玩家名称
    if (mode === 'pve-easy') {
        document.getElementById('white-name').textContent = 'AI (简单)';
    } else if (mode === 'pve-hard') {
        document.getElementById('white-name').textContent = 'AI (困难)';
    } else {
        document.getElementById('white-name').textContent = '白方';
    }
    
    initGame();
}

// 返回菜单
function backToMenu() {
    document.getElementById('game-over-modal').classList.remove('show');
    document.getElementById('game-container').style.display = 'none';
    document.getElementById('mode-selector').style.display = 'block';
    document.getElementById('white-name').textContent = '白方';
}

// 初始化游戏
function initGame() {
    board = Array(BOARD_SIZE).fill(null).map(() => Array(BOARD_SIZE).fill(EMPTY));
    
    // 初始化中间四个棋子
    const mid = BOARD_SIZE / 2;
    board[mid - 1][mid - 1] = WHITE;
    board[mid - 1][mid] = BLACK;
    board[mid][mid - 1] = BLACK;
    board[mid][mid] = WHITE;
    
    currentPlayer = BLACK;
    gameOver = false;
    isAiThinking = false;
    
    renderBoard();
    updateScore();
    updateMessage();
}

// 渲染棋盘
function renderBoard() {
    const boardElement = document.getElementById('board');
    boardElement.innerHTML = '';
    
    for (let row = 0; row < BOARD_SIZE; row++) {
        for (let col = 0; col < BOARD_SIZE; col++) {
            const cell = document.createElement('div');
            cell.className = 'cell';
            cell.dataset.row = row;
            cell.dataset.col = col;
            
            if (board[row][col] === BLACK) {
                const piece = document.createElement('div');
                piece.className = 'piece black';
                cell.appendChild(piece);
            } else if (board[row][col] === WHITE) {
                const piece = document.createElement('div');
                piece.className = 'piece white';
                cell.appendChild(piece);
            } else if (isValidMove(row, col, currentPlayer) && !isAiThinking) {
                cell.classList.add('valid-move');
            }
            
            cell.addEventListener('click', () => handleCellClick(row, col));
            boardElement.appendChild(cell);
        }
    }
}

// 处理点击事件
function handleCellClick(row, col) {
    if (gameOver || board[row][col] !== EMPTY || !isValidMove(row, col, currentPlayer) || isAiThinking) {
        return;
    }
    
    // 如果是人机模式且当前是 AI 回合，不允许玩家操作
    if (gameMode !== 'pvp' && currentPlayer === aiPlayer) {
        return;
    }
    
    makeMove(row, col, currentPlayer);
    nextTurn();
}

// 执行移动
function makeMove(row, col, player) {
    board[row][col] = player;
    
    // 翻转所有方向上被夹住的棋子
    for (const [dx, dy] of directions) {
        const toFlip = [];
        let x = row + dx;
        let y = col + dy;
        
        while (x >= 0 && x < BOARD_SIZE && y >= 0 && y < BOARD_SIZE) {
            if (board[x][y] === EMPTY) break;
            if (board[x][y] === player) {
                // 找到了同色棋子，翻转中间的所有棋子
                for (const [fx, fy] of toFlip) {
                    board[fx][fy] = player;
                }
                break;
            }
            toFlip.push([x, y]);
            x += dx;
            y += dy;
        }
    }
}

// 下一回合
function nextTurn() {
    currentPlayer = currentPlayer === BLACK ? WHITE : BLACK;
    
    // 检查当前玩家是否有合法移动
    if (!hasValidMoves(currentPlayer)) {
        currentPlayer = currentPlayer === BLACK ? WHITE : BLACK;
        
        // 如果两个玩家都没有合法移动，游戏结束
        if (!hasValidMoves(currentPlayer)) {
            endGame();
            return;
        }
    }
    
    renderBoard();
    updateScore();
    updateMessage();
    
    // 如果是 AI 回合，让 AI 下棋
    if (gameMode !== 'pvp' && currentPlayer === aiPlayer && !gameOver) {
        isAiThinking = true;
        updateMessage();
        setTimeout(() => {
            aiMove();
            isAiThinking = false;
        }, 800); // AI 思考延迟
    }
}

// AI 移动
function aiMove() {
    let move;
    
    if (gameMode === 'pve-easy') {
        move = getRandomMove();
    } else if (gameMode === 'pve-hard') {
        move = getBestMove();
    }
    
    if (move) {
        makeMove(move.row, move.col, aiPlayer);
        nextTurn();
    }
}

// 获取随机移动（简单 AI）
function getRandomMove() {
    const validMoves = [];
    
    for (let row = 0; row < BOARD_SIZE; row++) {
        for (let col = 0; col < BOARD_SIZE; col++) {
            if (isValidMove(row, col, aiPlayer)) {
                validMoves.push({ row, col });
            }
        }
    }
    
    if (validMoves.length > 0) {
        return validMoves[Math.floor(Math.random() * validMoves.length)];
    }
    
    return null;
}

// 获取最佳移动（困难 AI - 使用贪心策略）
function getBestMove() {
    let bestMove = null;
    let bestScore = -Infinity;
    
    // 位置权重（角落和边缘更有价值）
    const weights = [
        [100, -20, 10, 5, 5, 10, -20, 100],
        [-20, -50, -2, -2, -2, -2, -50, -20],
        [10, -2, 5, 1, 1, 5, -2, 10],
        [5, -2, 1, 0, 0, 1, -2, 5],
        [5, -2, 1, 0, 0, 1, -2, 5],
        [10, -2, 5, 1, 1, 5, -2, 10],
        [-20, -50, -2, -2, -2, -2, -50, -20],
        [100, -20, 10, 5, 5, 10, -20, 100]
    ];
    
    for (let row = 0; row < BOARD_SIZE; row++) {
        for (let col = 0; col < BOARD_SIZE; col++) {
            if (isValidMove(row, col, aiPlayer)) {
                // 计算这步棋的得分
                const flips = countFlips(row, col, aiPlayer);
                const positionValue = weights[row][col];
                const score = flips + positionValue;
                
                if (score > bestScore) {
                    bestScore = score;
                    bestMove = { row, col };
                }
            }
        }
    }
    
    return bestMove;
}

// 计算翻转的棋子数量
function countFlips(row, col, player) {
    let count = 0;
    const opponent = player === BLACK ? WHITE : BLACK;
    
    for (const [dx, dy] of directions) {
        let x = row + dx;
        let y = col + dy;
        let tempCount = 0;
        
        while (x >= 0 && x < BOARD_SIZE && y >= 0 && y < BOARD_SIZE) {
            if (board[x][y] === EMPTY) break;
            if (board[x][y] === opponent) {
                tempCount++;
            } else if (board[x][y] === player) {
                count += tempCount;
                break;
            }
            x += dx;
            y += dy;
        }
    }
    
    return count;
}

// 检查是否为合法移动
function isValidMove(row, col, player) {
    if (board[row][col] !== EMPTY) return false;
    
    const opponent = player === BLACK ? WHITE : BLACK;
    
    for (const [dx, dy] of directions) {
        let x = row + dx;
        let y = col + dy;
        let hasOpponent = false;
        
        while (x >= 0 && x < BOARD_SIZE && y >= 0 && y < BOARD_SIZE) {
            if (board[x][y] === EMPTY) break;
            if (board[x][y] === opponent) {
                hasOpponent = true;
            } else if (board[x][y] === player) {
                if (hasOpponent) return true;
                break;
            }
            x += dx;
            y += dy;
        }
    }
    
    return false;
}

// 检查玩家是否有合法移动
function hasValidMoves(player) {
    for (let row = 0; row < BOARD_SIZE; row++) {
        for (let col = 0; col < BOARD_SIZE; col++) {
            if (isValidMove(row, col, player)) {
                return true;
            }
        }
    }
    return false;
}

// 更新分数显示
function updateScore() {
    let blackCount = 0;
    let whiteCount = 0;
    
    for (let row = 0; row < BOARD_SIZE; row++) {
        for (let col = 0; col < BOARD_SIZE; col++) {
            if (board[row][col] === BLACK) blackCount++;
            if (board[row][col] === WHITE) whiteCount++;
        }
    }
    
    document.getElementById('black-score').textContent = blackCount;
    document.getElementById('white-score').textContent = whiteCount;
    
    // 更新当前玩家高亮
    const blackInfo = document.getElementById('black-info');
    const whiteInfo = document.getElementById('white-info');
    
    if (currentPlayer === BLACK) {
        blackInfo.classList.add('active');
        whiteInfo.classList.remove('active');
    } else {
        whiteInfo.classList.add('active');
        blackInfo.classList.remove('active');
    }
}

// 更新消息显示
function updateMessage() {
    const message = document.getElementById('message');
    if (gameOver) {
        message.textContent = '';
    } else if (isAiThinking) {
        message.textContent = '🤔 AI 思考中...';
    } else if (gameMode !== 'pvp' && currentPlayer === aiPlayer) {
        message.textContent = '⚪ AI 回合';
    } else {
        message.textContent = currentPlayer === BLACK ? '⚫ 黑方回合' : '⚪ 白方回合';
    }
}

// 游戏结束
function endGame() {
    gameOver = true;
    
    const blackScore = parseInt(document.getElementById('black-score').textContent);
    const whiteScore = parseInt(document.getElementById('white-score').textContent);
    
    let winnerText = '';
    let winnerIcon = '';
    let message = '';
    
    if (blackScore > whiteScore) {
        winnerText = '黑方获胜！';
        winnerIcon = '⚫';
        if (gameMode === 'pvp') {
            message = '恭喜黑方取得胜利！';
        } else {
            message = '恭喜你战胜了 AI！';
        }
    } else if (whiteScore > blackScore) {
        winnerText = gameMode === 'pvp' ? '白方获胜！' : 'AI 获胜！';
        winnerIcon = '⚪';
        if (gameMode === 'pvp') {
            message = '恭喜白方取得胜利！';
        } else {
            message = 'AI 获胜了，再接再厉！';
        }
    } else {
        winnerText = '平局！';
        winnerIcon = '🤝';
        message = '势均力敌，不分胜负！';
    }
    
    document.getElementById('modal-icon').textContent = winnerIcon;
    document.getElementById('modal-title').textContent = winnerText;
    document.getElementById('modal-message').textContent = message;
    document.getElementById('modal-score').textContent = `最终比分：黑方 ${blackScore} - ${whiteScore} 白方`;
    document.getElementById('game-over-modal').classList.add('show');
    
    updateMessage();
}

// 重置游戏
function resetGame() {
    document.getElementById('game-over-modal').classList.remove('show');
    initGame();
}

// 事件监听
document.getElementById('reset-btn').addEventListener('click', resetGame);
document.getElementById('play-again-btn').addEventListener('click', resetGame);
