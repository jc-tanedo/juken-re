import React, { act } from 'react';
import { createRoot } from 'test-renderer';
import useReviewSession from './useReviewSession';
import useReviewAnswers from './useReviewAnswers';

jest.mock('easy-peasy', () => ({
  useStoreState: select => select({ session: { userSettings: {} } }),
}));

const reviews = [
  { id: 1, data: { subject_id: 11, subject_type: 'radical' } },
  { id: 2, data: { subject_id: 12, subject_type: 'vocabulary' } },
];
const subjects = [
  { id: 11, object: 'radical', data: { characters: '一' } },
  { id: 12, object: 'vocabulary', data: { characters: '二' } },
];

test('Undo restores the latest manual grade and commits the earlier review exactly once', async () => {
  jest.useFakeTimers();
  global.IS_REACT_ACT_ENVIRONMENT = true;
  const submitReview = jest.fn();
  const recordMistake = jest.fn();
  const root = createRoot();
  let answers;

  function Reviews() {
    answers = useReviewAnswers(reviews, subjects, { submitReview, recordMistake });
    return null;
  }

  try {
    await act(async () => root.render(<Reviews />));
    const first = answers.queue.find(card => card.review.id === 1);
    await act(async () => answers.submit(first, true));
    expect(submitReview).not.toHaveBeenCalled();

    const second = answers.queue.find(card => card.review.id === 2);
    await act(async () => answers.submit(second, false));
    expect(answers.undo.pendingLabel).toBe('二 (Missed)');
    expect(submitReview).toHaveBeenCalledTimes(1);
    expect(submitReview).toHaveBeenCalledWith(expect.objectContaining({ reviewId: 1 }));
    expect(recordMistake).not.toHaveBeenCalled();

    await act(async () => answers.undo.undo());
    await act(async () => jest.advanceTimersByTime(3000));
    expect(answers.stats.reviews.completed).toBe(1);
    expect(answers.queue).toContain(second);
    expect(submitReview).toHaveBeenCalledTimes(1);
    expect(recordMistake).not.toHaveBeenCalled();

    await act(async () => answers.submit(second, true));
    expect(answers.stats.reviews).toMatchObject({ completed: 1, unfinished: 1 });
    expect(answers.undo.pendingLabel).toBe('二 (Correct)');
    await act(async () => answers.undo.undo());
    expect(answers.stats.reviews).toMatchObject({ completed: 1, unfinished: 0 });

    await act(async () => answers.submit(second, false));
    await act(async () => jest.advanceTimersByTime(3000));
    expect(recordMistake).toHaveBeenCalledTimes(1);
    expect(recordMistake).toHaveBeenCalledWith(12, expect.any(Number));
    expect(submitReview).toHaveBeenCalledTimes(1);
  } finally {
    await act(async () => root.unmount());
    jest.useRealTimers();
  }
});

test('grading a completed Card twice preserves the other Cards and completes its Review once', async () => {
  global.IS_REACT_ACT_ENVIRONMENT = true;
  const root = createRoot();
  const complete = jest.fn();
  let session;
  function Practice() {
    session = useReviewSession(reviews, subjects);
    return null;
  }
  try {
    await act(async () => root.render(<Practice />));
    const card = session.queue.find(item => item.review.id === 1);
    const remaining = session.queue.filter(item => item !== card);
    await act(async () => {
      session.submitAnswer(card, true, complete);
      session.submitAnswer(card, true, complete);
    });
    await act(async () => session.submitAnswer(card, true, complete));
    expect(session.queue).toEqual(remaining);
    expect(session.stats.cards.completed).toBe(1);
    expect(complete).toHaveBeenCalledTimes(1);
  } finally {
    await act(async () => root.unmount());
  }
});
