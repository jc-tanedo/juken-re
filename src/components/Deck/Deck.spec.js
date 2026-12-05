import React, { act } from 'react';
import { Animated, Platform } from 'react-native';
import { createRoot } from 'test-renderer';
import Deck from './Deck';

const nativeTest = Platform.OS === 'web' ? test.skip : test;

nativeTest('a late swipe completion cannot dismiss a card restored by Undo', async () => {
  global.IS_REACT_ACT_ENVIRONMENT = true;
  const exits = [];
  const timing = jest.spyOn(Animated, 'timing').mockImplementation(() => ({
    start: finish => exits.push(finish),
  }));
  const root = createRoot();
  const actionsRef = { current: null };
  const dismiss = jest.fn();
  const restored = { id: 'restored' };
  const next = { id: 'next' };
  const render = cards => root.render(
    <Deck cards={cards} dismissCard={dismiss} actionsRef={actionsRef} renderCard={() => null} revealed />
  );

  try {
    await act(async () => render([next]));
    await act(async () => actionsRef.current.swipeRight());
    await act(async () => render([restored, next]));
    await act(async () => exits[0]({ finished: true }));
    expect(dismiss).not.toHaveBeenCalled();

    await act(async () => actionsRef.current.swipeRight());
    await act(async () => exits[1]({ finished: true }));
    expect(dismiss).toHaveBeenCalledTimes(1);
    expect(dismiss).toHaveBeenLastCalledWith('right');
  } finally {
    await act(async () => root.unmount());
    timing.mockRestore();
  }
});
