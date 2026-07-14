import React, { useEffect, useRef } from 'react';
import { useVoice } from '../contexts/VoiceContext';

export default function SynchronizedText({ text, className }) {
  const { highlightText, highlightIndex, isSpeaking, listeningState } = useVoice();
  const activeWordRef = useRef(null);

  useEffect(() => {
    if (activeWordRef.current) {
      activeWordRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [highlightIndex, isSpeaking, listeningState]);

  if (!text) return null;

  const isSpeakingOrPaused = isSpeaking || listeningState === "PAUSED";
  const isActive = isSpeakingOrPaused && highlightText && text.includes(highlightText.trim());

  // Split text into logical sentences based on punctuation
  const sentences = [];
  let currentStart = 0;
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (['.', '?', '!', ':', ';'].includes(char)) {
      let j = i + 1;
      while (j < text.length && /\s/.test(text[j])) {
        j++;
      }
      sentences.push({
        content: text.substring(currentStart, j),
        startIdx: currentStart,
        endIdx: j
      });
      currentStart = j;
      i = j - 1;
    }
  }
  if (currentStart < text.length) {
    sentences.push({
      content: text.substring(currentStart, text.length),
      startIdx: currentStart,
      endIdx: text.length
    });
  }

  return (
    <span className={className}>
      {sentences.map((sentence, idx) => {
        const isCurrentSentence = isActive && highlightIndex >= sentence.startIdx && highlightIndex < sentence.endIdx;
        
        if (!isCurrentSentence) {
          return (
            <span key={idx}>
              {sentence.content}
            </span>
          );
        }

        const relativeIndex = highlightIndex - sentence.startIdx;
        let endOfWord = relativeIndex;
        
        // skip any immediate whitespace/punctuation if relativeIndex landed on it
        while (endOfWord < sentence.content.length && /[\s.,!?;:]/.test(sentence.content[endOfWord])) {
          endOfWord++;
        }
        
        // advance to end of current word (next space or punctuation)
        while (endOfWord < sentence.content.length && !/[\s.,!?;:]/.test(sentence.content[endOfWord])) {
          endOfWord++;
        }

        const highlightedPart = sentence.content.substring(0, endOfWord);
        const unhighlightedPart = sentence.content.substring(endOfWord);

        return (
          <span 
            key={idx}
            ref={activeWordRef}
            className="box-decoration-clone"
          >
            <span className="bg-yellow-400 text-black font-bold rounded-sm shadow-sm transition-all duration-200">
              {highlightedPart}
            </span>
            <span>{unhighlightedPart}</span>
          </span>
        );
      })}
    </span>
  );
}
