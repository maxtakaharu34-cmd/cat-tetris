import CatTetrisGame from '../components/CatTetrisGame';

function Index() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-[#0d0015] via-[#1a0a2e] to-[#0d0015] flex flex-col items-center justify-center p-4">
      {/* Title */}
      <div className="text-center mb-4">
        <h1 className="text-4xl md:text-5xl font-black tracking-tight bg-gradient-to-r from-purple-400 via-pink-400 to-yellow-400 bg-clip-text text-transparent">
          Cat Tetris
        </h1>
        <p className="text-purple-300/60 text-sm mt-1">Stack the kitties!</p>
      </div>

      <CatTetrisGame />

      <p className="text-purple-400/30 text-xs mt-4">
        A purrfect puzzle game
      </p>
    </div>
  );
}

export default Index;
