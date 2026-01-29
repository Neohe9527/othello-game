// 游戏常量
const BOARD_SIZE = 8;
const BLACK = 1;
const WHITE = 2;
const EMPTY = 0;

// 游戏状态
let board = [];
let currentPlayer = BLACK;
let gameOver = false;

// 方向数组（8个方向）
const directions = [
    [-1, -1], [-1, 0], [-1, 1],
    [0, -1],           [0, 1],
    [1, -1],  [1, 0],  [1, 1]
];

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
            } else if (isValidMove(row, col, currentPlayer)) {
                cell.classList.add('valid-move');
            }
            
            cell.addEventListener('click', () => handleCellClick(row, col));
            boardElement.appendChild(cell);
        }
    }
}

// 处理点击事件
function handleCellClick(row, col) {
    if (gameOver || board[row][col] !== EMPTY || !isValidMove(row, col, currentPlayer)) {
        return;
    }
    
    makeMove(row, col, currentPlayer);
    
    // 检查下一个玩家是否有合法移动
    currentPlayer = currentPlayer === BLACK ? WHITE : BLACK;
    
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
        message = '恭喜黑方取得胜利！';
    } else if (whiteScore > blackScore) {
        winnerText = '白方获胜！';
        winnerIcon = '⚪';
        message = '恭喜白方取得胜利！';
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

// 初始化游戏
initGame();
