import React from 'react';

export default function VoiceVisualizer({ state }) {
  // state can be: 'idle', 'listening', 'speaking', 'thinking'
  
  const getColors = () => {
    switch (state) {
      case 'listening':
        return 'from-red-500 to-amber-500 shadow-amber-500/50';
      case 'speaking':
        return 'from-cyan-500 to-blue-500 shadow-blue-500/50';
      case 'thinking':
        return 'from-purple-600 to-indigo-500 shadow-purple-500/50';
      default:
        return 'from-slate-600 to-slate-500 shadow-slate-500/20';
    }
  };

  const getLabel = () => {
    switch (state) {
      case 'listening':
        return 'Listening...';
      case 'speaking':
        return 'Speaking...';
      case 'thinking':
        return 'Analyzing...';
      default:
        return 'Voice Assistant Idle';
    }
  };

  return (
    <div className="flex flex-col items-center justify-center space-y-4 py-8">
      {/* Outer pulsing ring */}
      <div className={`relative flex items-center justify-center w-40 h-40 rounded-full bg-slate-900 border border-white/5 shadow-2xl transition-all duration-500`}>
        {/* Animated backdrop rings */}
        {state === 'listening' && (
          <>
            <div className="absolute inset-0 rounded-full bg-amber-500/10 animate-ping" />
            <div className="absolute -inset-4 rounded-full bg-red-500/5 animate-pulse" />
          </>
        )}
        {state === 'speaking' && (
          <>
            <div className="absolute inset-0 rounded-full bg-cyan-500/10 animate-ping" />
            <div className="absolute -inset-4 rounded-full bg-blue-500/5 animate-pulse" />
          </>
        )}
        {state === 'thinking' && (
          <div className="absolute inset-0 rounded-full bg-purple-500/20 animate-spin duration-3000 border-t-2 border-purple-500" />
        )}

        {/* Center Button-like indicator */}
        <div className={`w-28 h-28 rounded-full bg-gradient-to-tr ${getColors()} shadow-lg flex items-center justify-center z-10 transition-all duration-500`}>
          <div className="flex items-end justify-center space-x-1.5 h-10">
            {/* Visualizer wave bars */}
            {[1, 2, 3, 4, 5, 6].map((i) => {
              let animClass = '';
              if (state === 'listening') animClass = 'animate-listening-bar';
              else if (state === 'speaking') animClass = 'animate-speaking-bar';
              else if (state === 'thinking') animClass = 'animate-thinking-bar';
              else animClass = 'h-2';

              // Vary heights
              const heights = ['h-4', 'h-8', 'h-10', 'h-7', 'h-9', 'h-5'];
              return (
                <div
                  key={i}
                  className={`w-2 bg-white rounded-full transition-all duration-300 ${heights[i - 1]} ${animClass}`}
                  style={{ animationDelay: `${i * 0.1}s` }}
                />
              );
            })}
          </div>
        </div>
      </div>

      <div className="text-center">
        <p className="text-lg font-semibold tracking-wide text-text uppercase">
          {getLabel()}
        </p>
        <p className="text-xs text-textMuted mt-1">
          {state === 'listening' 
            ? 'Speak clearly into the microphone' 
            : state === 'speaking' 
            ? 'Listen to the instructions'
            : state === 'thinking'
            ? 'Processing data locally'
            : 'Say commands or tap icons to interact'}
        </p>
      </div>

      {/* Embedded CSS animation for individual bars */}
      <style>{`
        @keyframes listening-bar {
          0%, 100% { height: 16px; }
          50% { height: 48px; }
        }
        @keyframes speaking-bar {
          0%, 100% { height: 12px; }
          50% { height: 38px; }
        }
        @keyframes thinking-bar {
          0%, 100% { height: 8px; }
          50% { height: 24px; }
        }
        .animate-listening-bar {
          animation: listening-bar 0.8s ease-in-out infinite;
        }
        .animate-speaking-bar {
          animation: speaking-bar 1.2s ease-in-out infinite;
        }
        .animate-thinking-bar {
          animation: thinking-bar 1.5s ease-in-out infinite;
        }
      `}</style>
    </div>
  );
}
