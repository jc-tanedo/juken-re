import React, { act } from 'react';
import { createRoot } from 'test-renderer';
import { createAudioPlayer } from 'expo-audio';
import useStudyDeck from './useStudyDeck';

jest.mock('expo-audio', () => ({
  createAudioPlayer: jest.fn(() => ({ play: jest.fn(), remove: jest.fn() })),
}));
jest.mock('src/features/voice/speechService', () => ({
  speechService: { cancel: jest.fn() },
}));

const subjects = {
  1: { id: 1, data: { pronunciation_audios: [{ url: 'https://example.com/ichi.mp3', content_type: 'audio/mpeg' }] } },
  2: { id: 2, data: {} },
};
const cards = [
  { id: 'one', review: { data: { subject_id: 1 } }, reviewType: 'reading' },
  { id: 'two', review: { data: { subject_id: 2 } }, reviewType: 'meaning' },
];

test('one card reveal enables manual grading and plays pronunciation once across layouts', async () => {
  global.IS_REACT_ACT_ENVIRONMENT = true;
  const root = createRoot();
  let deck;
  function Study({ queue, layout }) {
    deck = useStudyDeck({ queue, subjectsDict: subjects, layout, autoplayAudio: true });
    return null;
  }

  try {
    await act(async () => root.render(<Study queue={cards} layout={{ isWide: true }} />));
    expect(deck.manual.showReveal).toBe(true);
    expect(deck.manual.showGrades).toBe(false);
    await act(async () => deck.manual.reveal());
    expect(deck.isTopRevealed).toBe(true);
    expect(deck.manual.showGrades).toBe(true);
    expect(createAudioPlayer).toHaveBeenCalledTimes(1);

    await act(async () => root.render(<Study queue={cards} layout={{ isTabletop: true }} />));
    await act(async () => deck.manual.reveal());
    expect(deck.manual.showGrades).toBe(true);
    expect(createAudioPlayer).toHaveBeenCalledTimes(1);

    await act(async () => root.render(<Study queue={cards.slice(1)} layout={{ isTabletop: true }} />));
    expect(deck.isTopRevealed).toBe(false);
    expect(deck.manual.showReveal).toBe(true);
    expect(deck.manual.showGrades).toBe(false);
  } finally {
    await act(async () => root.unmount());
  }
});
