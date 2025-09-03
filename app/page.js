//nothing showing in consoe nothing changed please tell correct solution i am providing my whole code again review properly an find mistake

"use client";
import { useEffect, useMemo, useState } from "react";
import { db } from "@/lib/firebase";
import { ref, set, onValue, update, get } from "firebase/database";

export default function Home() {
  const [clientId, setClientId] = useState("");
  const [roomInput, setRoomInput] = useState("");
  const [roomId, setRoomId] = useState("");
  const [gameData, setGameData] = useState(null); // { board, xIsNext, playerX, playerO, winner }

  // stable client id per browser
  useEffect(() => {
    let id = localStorage.getItem("tttClientId");
    if (!id) {
      id = Math.random().toString(36).slice(2) + Date.now().toString(36);
      localStorage.setItem("tttClientId", id);
    }
    setClientId(id);
  }, []);


  // subscribe to game updates
useEffect(() => {
  if (!roomId) {
    setGameData(null);
    return;
  }
  const roomRef = ref(db, `games/${roomId}`);

  const callback = (snap) => {
    if (snap.exists()) {
      console.log("Realtime update:", snap.val());
      setGameData(snap.val());
    } else {
      setGameData(null);
    }
  };

  onValue(roomRef, callback);

  // clean up properly
  return () => {
    import("firebase/database").then(({ off }) => {
      off(roomRef, "value", callback);
    });
  };
}, [roomId]);



  // role in this room
  const myRole = useMemo(() => {
    if (!gameData) return null;
    if (clientId === gameData.playerX) return "X";
    if (clientId === gameData.playerO) return "O";
    return "spectator";
  }, [gameData, clientId]);

  const isMyTurn = useMemo(() => {
    if (!gameData || !myRole) return false;
    return (gameData.xIsNext && myRole === "X") || (!gameData.xIsNext && myRole === "O");
  }, [gameData, myRole]);

  // winner calculation (returns winning combo or null)
  function findWinningLine(board) {
    const lines = [
      [0, 1, 2],
      [3, 4, 5],
      [6, 7, 8],
      [0, 3, 6],
      [1, 4, 7],
      [2, 5, 8],
      [0, 4, 8],
      [2, 4, 6],
    ];
    for (const combo of lines) {
      const [a, b, c] = combo;
      if (board[a] && board[a] === board[b] && board[a] === board[c]) {
        return combo;
      }
    }
    return null;
  }

  // create new game (creator becomes X)
  async function createGame() {
    const id = Math.random().toString(36).slice(2, 8);
    const roomRef = ref(db, `games/${id}`);
    await set(roomRef, {
      board: Array(9).fill(null),
      xIsNext: true,
      playerX: clientId,
      playerO: null,
      winner: null,
    });
    setRoomId(id);
    setRoomInput(id);
  }

  // join existing game and claim seat if available
  async function joinGameById(id) {
    if (!id) return alert("Enter a room ID");
    const roomRef = ref(db, `games/${id}`);
    const snap = await get(roomRef);
    if (!snap.exists()) {
      alert("Game not found!");
      return;
    }
    const data = snap.val();
    // claim seats
    if (!data.playerX) {
      await update(roomRef, { playerX: clientId });
    } else if (!data.playerO && data.playerX !== clientId) {
      await update(roomRef, { playerO: clientId });
    }
    setRoomId(id);
    setRoomInput(id);
  }

  // make a move (only allowed if it's your turn, not taken, and no winner)
// REPLACE your existing makeMove function with this one
      async function makeMove(i) {
  // basic guards
  if (!roomId || !gameData) return;
  if (gameData.winner) return;    // game already finished
  if (!isMyTurn) return;          // not this client's turn

  const roomRef = ref(db, `games/${roomId}`);

  // normalize board: ensure an array of length 9 with only "X", "O" or null
  const board = (Array.isArray(gameData.board) ? [...gameData.board] : Array(9).fill(null))
    .map((cell) => (cell === undefined ? null : cell));

  // cell already taken?
  if (board[i]) return;

  // place move
  board[i] = gameData.xIsNext ? "X" : "O";

  // determine winner (returns "X" or "O" or null)
  const lines = [
    [0, 1, 2],
    [3, 4, 5],
    [6, 7, 8],
    [0, 3, 6],
    [1, 4, 7],
    [2, 5, 8],
    [0, 4, 8],
    [2, 4, 6],
  ];
  let winner = null;
  for (const [a, b, c] of lines) {
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      winner = board[a];
      break;
    }
  }

  console.log("makeMove:", { idx: i, board, winner, roomId });

  // write clean data to Realtime DB
  await update(roomRef, {
    board,
    xIsNext: !gameData.xIsNext,
    winner: winner,
  });
}




  // restart the game without leaving the room
  async function restartGame() {
    if (!roomId) return;
    // only allow restart if player in room (or allow anyone? here allow any connected player)
    await update(ref(db, `games/${roomId}`), {
      board: Array(9).fill(null),
      xIsNext: true,
      winner: null,
    });
  }

  // copy room id to clipboard
  async function copyRoom() {
    if (!roomId) return;
    try {
      await navigator.clipboard.writeText(roomId);
      alert("Room code copied to clipboard!");
    } catch {
      alert("Copy failed — select and copy manually.");
    }
  }

  // leave room locally (does not delete the room)
  function leaveRoom() {
    setRoomId("");
    setRoomInput("");
    setGameData(null);
  }


  function calculateWinner(board) {
  const lines = [
    [0, 1, 2],
    [3, 4, 5],
    [6, 7, 8],
    [0, 3, 6],
    [1, 4, 7],
    [2, 5, 8],
    [0, 4, 8],
    [2, 4, 6],
  ];
  for (let [a, b, c] of lines) {
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return board[a]; // "X" or "O"
    }
  }
  return null;
}


  // compute SVG line coordinates (300x300 grid)
  function winningLineCoords(combo) {
    // mapping from index => center coordinates in 300x300
    const centers = [
      [50, 50],
      [150, 50],
      [250, 50],
      [50, 150],
      [150, 150],
      [250, 150],
      [50, 250],
      [150, 250],
      [250, 250],
    ];
    const [a, b, c] = combo;
    const [x1, y1] = centers[a];
    const [x3, y3] = centers[c];
    return { x1, y1, x3, y3 };
  }

  // UI rendering
  return (
    <main className="min-h-screen bg-gradient-to-b from-gray-900 to-black flex items-center justify-center p-6">
      <div className="w-full max-w-md bg-gradient-to-br from-gray-800/60 to-gray-900/60 border border-gray-700 rounded-2xl p-6 shadow-2xl">
        <div className="flex items-center justify-between mb-4">
          <h1 className="text-2xl font-extrabold text-white">Tic Tac Toe — Multiplayer</h1>

          <div className="text-right">
            <div className="text-xs text-gray-400">You (client)</div>
            <div className="font-mono text-sm text-white">{clientId.slice(0, 8)}</div>
          </div>
        </div>

        {!roomId ? (
          <div className="flex flex-col gap-3">
            <button
              onClick={createGame}
              className="w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black font-semibold transition"
            >
              Create Game (Be X)
            </button>

            <div className="flex gap-2">
              <input
                value={roomInput}
                onChange={(e) => setRoomInput(e.target.value.trim())}
                placeholder="Enter Room ID"
                className="flex-1 rounded-xl px-3 py-2 bg-gray-800 border border-gray-700 text-white outline-none"
              />
              <button
                onClick={() => joinGameById(roomInput)}
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 transition"
              >
                Join
              </button>
            </div>

            <p className="text-xs text-gray-400">Tip: open another tab (or incognito) to join as the other player.</p>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-4">
            {/* header with room + copy + leave */}
            <div className="w-full flex items-center justify-between">
              <div>
                <div className="text-xs text-gray-400">Room</div>
                <div className="font-mono text-lg text-white flex items-center gap-2">
                  {roomId}
                  <button
                    onClick={copyRoom}
                    className="text-xs px-2 py-1 bg-gray-700/60 rounded hover:bg-gray-700/80"
                    title="Copy room code"
                  >
                    📋
                  </button>
                </div>
              </div>

              <div className="text-right">
                <div className="text-xs text-gray-400">You are</div>
                <div className="font-semibold text-white">
                  {myRole ? (myRole === "spectator" ? "Spectator" : `Player ${myRole}`) : "—"}
                </div>
                <div className="text-xs text-gray-400">{gameData?.playerX ? `X: ${gameData.playerX.slice(0,6)}` : "X: —"}</div>
                <div className="text-xs text-gray-400">{gameData?.playerO ? `O: ${gameData.playerO?.slice(0,6)}` : "O: —"}</div>
              </div>
            </div>

            {/* board area (300x300) with SVG overlay */}
            <div className="relative w-[300px] h-[300px] bg-gray-900/60 rounded-xl p-2 border border-gray-800">
              <div
                className="grid grid-cols-3 gap-2 w-full h-full"
                // cell buttons will fill this grid
              >
                {Array.from({ length: 9 }).map((_, i) => {
                  const value = gameData?.board?.[i] ?? null;
                  return (
                    <button
    key={i}
    onClick={() => makeMove(i)}
    disabled={!isMyTurn || !!value || !!gameData?.winner || myRole === "spectator"} // ⬅️ add this
    className={`flex items-center justify-center text-4xl font-extrabold rounded-md transition transform
    ${value ? (value === "X" ? "text-amber-300" : "text-emerald-300") : "text-gray-200"}
    ${!value ? "hover:scale-[1.03]" : ""}
    bg-gradient-to-b from-gray-800 to-gray-900 border border-gray-700`}
>
  {value || ""}  {/* ⬅️ makes sure it shows X or O once board updates */}
</button>

                  );
                })}
              </div>

              {/* SVG winning line overlay */}
              {gameData?.winner && findWinningLine(gameData.board) && (
                <svg
                  viewBox="0 0 300 300"
                  className="absolute inset-0 w-full h-full pointer-events-none"
                >
                  <defs>
                    <linearGradient id="g" x1="0" x2="1">
                      <stop offset="0" stopColor="#ff8a00" />
                      <stop offset="1" stopColor="#ff1e56" />
                    </linearGradient>
                  </defs>
                  {(() => {
                    const combo = findWinningLine(gameData.board);
                    const { x1, y1, x3, y3 } = winningLineCoords(combo);
                    return (
                      <line
                        x1={x1}
                        y1={y1}
                        x2={x3}
                        y2={y3}
                        stroke="url(#g)"
                        strokeWidth="14"
                        strokeLinecap="round"
                        style={{ filter: "drop-shadow(0 6px 12px rgba(255,30,86,0.25))" }}
                      />
                    );
                  })()}
                </svg>
              )}
            </div>

            {/* controls and status */}
            <div className="w-full flex items-center justify-between">
              <div>
                {gameData?.winner ? (
                  <div className="text-green-400 font-bold">Winner: {gameData.winner}</div>
                ) : (
                  <div className="text-gray-300">
                    Turn: <span className="font-semibold">{gameData?.xIsNext ? "X" : "O"}</span>
                    {myRole !== "spectator" && (isMyTurn ? " — your move" : " — wait")}
                  </div>
                )}
              </div>

              <div className="flex gap-2">
                <button
                  onClick={restartGame}
                  className="px-3 py-1 rounded-md bg-yellow-500 hover:bg-yellow-400 text-black font-medium"
                >
                  Restart
                </button>
                <button
                  onClick={leaveRoom}
                  className="px-3 py-1 rounded-md bg-red-600 hover:bg-red-500 text-white font-medium"
                >
                  Leave
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}