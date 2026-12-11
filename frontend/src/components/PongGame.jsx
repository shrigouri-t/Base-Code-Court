import { useEffect, useRef, useState } from "react";

const WIDTH = 640;
const HEIGHT = 220;
const PADDLE_WIDTH = 9;
const PADDLE_HEIGHT = 48;
const BALL_SIZE = 8;
const WINNING_SCORE = 5;

function createGame() {
  return {
    ballX: WIDTH / 2,
    ballY: HEIGHT / 2,
    ballVX: 4,
    ballVY: 2,
    playerY: (HEIGHT - PADDLE_HEIGHT) / 2,
    computerY: (HEIGHT - PADDLE_HEIGHT) / 2,
    playerScore: 0,
    computerScore: 0,
  };
}

function PongGame() {
  const canvasRef = useRef(null);
  const gameRef = useRef(createGame());
  const keysRef = useRef({ up: false, down: false });
  const winnerRef = useRef("");
  const [scores, setScores] = useState({ player: 0, computer: 0 });
  const [winner, setWinner] = useState("");
  const [hidden, setHidden] = useState(false);
  const [resetKey, setResetKey] = useState(0);

  useEffect(() => {
    if (hidden) return undefined;

    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return undefined;

    const game = gameRef.current;
    let animationFrame;
    let previousTime = 0;

    function draw() {
      context.clearRect(0, 0, WIDTH, HEIGHT);
      context.setLineDash([5, 8]);
      context.strokeStyle = "rgba(169, 197, 187, 0.35)";
      context.beginPath();
      context.moveTo(WIDTH / 2, 0);
      context.lineTo(WIDTH / 2, HEIGHT);
      context.stroke();
      context.setLineDash([]);

      context.fillStyle = "#72dfb7";
      context.fillRect(22, game.playerY, PADDLE_WIDTH, PADDLE_HEIGHT);
      context.fillStyle = "#d7f44d";
      context.fillRect(WIDTH - 22 - PADDLE_WIDTH, game.computerY, PADDLE_WIDTH, PADDLE_HEIGHT);
      context.fillStyle = "#fffaf0";
      context.fillRect(game.ballX - BALL_SIZE / 2, game.ballY - BALL_SIZE / 2, BALL_SIZE, BALL_SIZE);

      if (winnerRef.current) {
        context.fillStyle = "rgba(17, 26, 35, 0.82)";
        context.fillRect(0, 0, WIDTH, HEIGHT);
        context.fillStyle = "#fffaf0";
        context.font = "700 20px monospace";
        context.textAlign = "center";
        context.fillText(winnerRef.current, WIDTH / 2, HEIGHT / 2 + 7);
      }
    }

    function scorePoint(side) {
      if (side === "player") {
        game.playerScore += 1;
        game.ballVX = 4;
      } else {
        game.computerScore += 1;
        game.ballVX = -4;
      }
      game.ballX = WIDTH / 2;
      game.ballY = HEIGHT / 2;
      game.ballVY = Math.random() < 0.5 ? -2.5 : 2.5;
      setScores({ player: game.playerScore, computer: game.computerScore });

      if (game.playerScore >= WINNING_SCORE || game.computerScore >= WINNING_SCORE) {
        winnerRef.current = game.playerScore > game.computerScore ? "YOU WIN!" : "COMPUTER WINS";
        setWinner(winnerRef.current);
      }
    }

    function animate(time) {
      const frameScale = previousTime
        ? Math.min((time - previousTime) / (1000 / 60), 2)
        : 1;
      previousTime = time;

      if (!winnerRef.current) {
        const keys = keysRef.current;
        if (keys.up) game.playerY -= 5 * frameScale;
        if (keys.down) game.playerY += 5 * frameScale;
        game.playerY = Math.max(0, Math.min(HEIGHT - PADDLE_HEIGHT, game.playerY));

        const computerCenter = game.computerY + PADDLE_HEIGHT / 2;
        const target = game.ballVX > 0 ? game.ballY : HEIGHT / 2;
        const computerDelta = target - computerCenter;
        game.computerY += Math.sign(computerDelta) * Math.min(Math.abs(computerDelta), 3.1 * frameScale);
        game.computerY = Math.max(0, Math.min(HEIGHT - PADDLE_HEIGHT, game.computerY));

        game.ballX += game.ballVX * frameScale;
        game.ballY += game.ballVY * frameScale;

        if (game.ballY <= BALL_SIZE / 2 || game.ballY >= HEIGHT - BALL_SIZE / 2) {
          game.ballVY *= -1;
        }

        const playerFace = 22 + PADDLE_WIDTH;
        const computerFace = WIDTH - 22 - PADDLE_WIDTH;
        if (
          game.ballVX < 0
          && game.ballX - BALL_SIZE / 2 <= playerFace
          && game.ballX >= 22
          && game.ballY >= game.playerY - BALL_SIZE / 2
          && game.ballY <= game.playerY + PADDLE_HEIGHT + BALL_SIZE / 2
        ) {
          game.ballX = playerFace + BALL_SIZE / 2;
          game.ballVX = Math.abs(game.ballVX);
          game.ballVY = ((game.ballY - (game.playerY + PADDLE_HEIGHT / 2)) / (PADDLE_HEIGHT / 2)) * 4;
        } else if (
          game.ballVX > 0
          && game.ballX + BALL_SIZE / 2 >= computerFace
          && game.ballX <= WIDTH - 22
          && game.ballY >= game.computerY - BALL_SIZE / 2
          && game.ballY <= game.computerY + PADDLE_HEIGHT + BALL_SIZE / 2
        ) {
          game.ballX = computerFace - BALL_SIZE / 2;
          game.ballVX = -Math.abs(game.ballVX);
          game.ballVY = ((game.ballY - (game.computerY + PADDLE_HEIGHT / 2)) / (PADDLE_HEIGHT / 2)) * 4;
        }

        if (game.ballX < 0) scorePoint("computer");
        else if (game.ballX > WIDTH) scorePoint("player");
      }

      draw();
      if (!winnerRef.current) animationFrame = window.requestAnimationFrame(animate);
    }

    animationFrame = window.requestAnimationFrame(animate);
    return () => {
      window.cancelAnimationFrame(animationFrame);
      keysRef.current = { up: false, down: false };
    };
  }, [hidden, resetKey]);

  function handleKeyDown(event) {
    if (event.key === "ArrowUp" || event.key.toLowerCase() === "w") {
      event.preventDefault();
      keysRef.current.up = true;
    } else if (event.key === "ArrowDown" || event.key.toLowerCase() === "s") {
      event.preventDefault();
      keysRef.current.down = true;
    }
  }

  function handleKeyUp(event) {
    if (event.key === "ArrowUp" || event.key.toLowerCase() === "w") {
      keysRef.current.up = false;
    } else if (event.key === "ArrowDown" || event.key.toLowerCase() === "s") {
      keysRef.current.down = false;
    }
  }

  function movePlayerToPointer(event) {
    const bounds = event.currentTarget.getBoundingClientRect();
    const pointerY = ((event.clientY - bounds.top) / bounds.height) * HEIGHT;
    gameRef.current.playerY = Math.max(
      0,
      Math.min(HEIGHT - PADDLE_HEIGHT, pointerY - PADDLE_HEIGHT / 2),
    );
  }

  function resetGame() {
    gameRef.current = createGame();
    winnerRef.current = "";
    setScores({ player: 0, computer: 0 });
    setWinner("");
    setResetKey((current) => current + 1);
  }

  function toggleHidden() {
    setHidden((current) => !current);
  }

  if (hidden) {
    return (
      <div className="pong-game pong-game-minimized">
        <span>Want to play a quick game while you wait?</span>
        <button className="pong-game-button" onClick={toggleHidden} type="button">
          Play Pong
        </button>
      </div>
    );
  }

  return (
    <section className="pong-game" aria-label="Pong mini-game">
      <div className="pong-game-heading">
        <div>
          <span className="pong-game-eyebrow">QUICK BREAK</span>
          <p>First to {WINNING_SCORE} wins.</p>
        </div>
        <div className="pong-game-score" aria-live="polite">
          <strong>You {scores.player}</strong>
          <span>–</span>
          <strong>CPU {scores.computer}</strong>
        </div>
        <button
          aria-label="Hide Pong"
          className="pong-game-hide"
          onClick={toggleHidden}
          type="button"
        >
          Hide
        </button>
      </div>

      <div
        className="pong-game-board"
        onKeyDown={handleKeyDown}
        onKeyUp={handleKeyUp}
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId);
          movePlayerToPointer(event);
        }}
        onPointerMove={(event) => {
          if (event.pointerType === "mouse" || event.buttons > 0) movePlayerToPointer(event);
        }}
        onBlur={() => {
          keysRef.current = { up: false, down: false };
        }}
        aria-label="Pong board. Move your paddle with the mouse, touch, arrow keys, or W and S."
        role="group"
        tabIndex={0}
      >
        <canvas
          aria-hidden="true"
          height={HEIGHT}
          ref={canvasRef}
          width={WIDTH}
        />
      </div>

      <div className="pong-game-controls">
        <span className="pong-game-instructions" aria-live="polite">
          {winner || "Move with mouse/touch or ↑ ↓ keys"}
        </span>
        {winner ? (
          <button className="pong-game-button" onClick={resetGame} type="button">
            Play again
          </button>
        ) : (
          <div className="pong-game-arrows">
            <button
              aria-label="Move paddle up"
              className="pong-game-button"
              onClick={() => {
                gameRef.current.playerY = Math.max(0, gameRef.current.playerY - 24);
              }}
              type="button"
            >
              Up
            </button>
            <button
              aria-label="Move paddle down"
              className="pong-game-button"
              onClick={() => {
                gameRef.current.playerY = Math.min(
                  HEIGHT - PADDLE_HEIGHT,
                  gameRef.current.playerY + 24,
                );
              }}
              type="button"
            >
              Down
            </button>
          </div>
        )}
      </div>
    </section>
  );
}

export default PongGame;
