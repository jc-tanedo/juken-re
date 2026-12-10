/**
 * Hook that controls a review session
 */

import { useState, useEffect, useMemo, useRef } from 'react';
import _ from 'lodash';
import listToDict from 'src/utils/listToDict';
import queueReviews from 'src/features/reviews/utils/queueReviews';

import { BACK_TO_BACK_MODE, MEANING, MEANING_FIRST, REVIEW_ORDER, isMeaningOnlySubject } from 'src/common/constants';
import { useStoreState } from 'easy-peasy';
import adjustQueue from 'src/features/reviews/utils/adjustQueue';

function initialProgress(queue) {
  return {
    queue, unfinishedReviews: {}, completedReviews: {}, incorrectReviews: {},
    incorrectMeanings: {}, incorrectReadings: {}, completedCards: {}, incorrectCards: {},
  };
}

export default (reviews, subjects) => {
  const [progress, setProgress] = useState(() => initialProgress([]));
  const latest = useRef(progress);
  const [subjectsDict, setSubjectsDict] = useState({});
  const [totalReviews, setTotalReviews] = useState(0);
  const [totalCards, setTotalCards] = useState(0);
  const { completedCards, completedReviews, unfinishedReviews, incorrectCards, incorrectReviews } = progress;

  function updateProgress(next) {
    latest.current = next;
    setProgress(next);
  }

  // Sort reading-meaning card pairs back-to-back according to the review order
  const userSettings = useStoreState(state => state?.session?.userSettings);
  const reviewStatsDict = useStoreState(state => state?.reviews?.reviewStats);
  const srsDict = useStoreState(state => state?.reviews?.srsSystems);
  const backToBackMode = _.get(userSettings, BACK_TO_BACK_MODE);
  const meaningFirst = _.get(userSettings, MEANING_FIRST);
  const reviewOrder = _.get(userSettings, REVIEW_ORDER);
  // Re-sort queue when the relevant user settings change
  useEffect(() => {
    updateProgress({ ...latest.current, queue: adjustQueue(latest.current.queue, backToBackMode, meaningFirst, reviewOrder, { reviewStatsDict, srsDict }) });
  }, [
    backToBackMode,
    meaningFirst,
    reviewOrder,
  ]);

  // refresh & reviews and subjects loaded
  useEffect(() => {
    if (_.isNil(reviews) || _.isNil(subjects)) return;

    // set reviews and subject data
    setSubjectsDict(listToDict(subjects));
    setTotalReviews(reviews ? reviews.length : 0);

    // create queue
    const _queue = queueReviews(reviews, subjects);
    updateProgress(initialProgress(adjustQueue(_queue, backToBackMode, meaningFirst, reviewOrder, { reviewStatsDict, srsDict })));
    setTotalCards(_queue.length);
  }, [
    reviews,
    subjects,
  ]);

  // calculate stats
  const stats = useMemo(() => {
    
    const totalCompletedCards = Object.keys(completedCards).length;
    const totalCompletedReviews = Object.keys(completedReviews).length;
    const totalUnfinishedReview = Object.keys(unfinishedReviews).length;
    let totalCorrectCards = 0;
    let totalIncorrectCards = 0;
    let totalCorrectReviews = 0;
    let totalIncorrectReviews = 0;
    let correctCardsPercent = 0;
    let incorrectCardsPercent = 0;
    let correctReviewsPercent = 0;
    let incorrectReviewsPercent = 0;

    if (totalCompletedCards !== 0) {
      const completed = Object.keys(completedCards);
      totalIncorrectCards = completed.reduce((acc, id) => acc + (incorrectCards[id] ? 1 : 0), 0);
      totalCorrectCards = totalCompletedCards - totalIncorrectCards;
      incorrectCardsPercent = Math.round((totalIncorrectCards / totalCompletedCards) * 100);
      correctCardsPercent = 100 - incorrectCardsPercent;
    }

    if (totalCompletedReviews !== 0) {
      const completed = Object.keys(completedReviews);
      totalIncorrectReviews = completed.reduce((acc, id) => acc + (incorrectReviews[id] ? 1 : 0), 0);
      totalCorrectReviews = totalCompletedReviews - totalIncorrectReviews;
      incorrectReviewsPercent = Math.round((totalIncorrectReviews / totalCompletedReviews) * 100);
      correctReviewsPercent = 100 - incorrectReviewsPercent;
    }

    return {
      cards: {
        completed: totalCompletedCards,
        correct: totalCorrectCards,
        incorrect: totalIncorrectCards,
        correctPercent: correctCardsPercent,
        incorrectPercent: incorrectCardsPercent,
      },
      reviews: {
        unfinished: totalUnfinishedReview,
        completed: totalCompletedReviews,
        correct: totalCorrectReviews,
        incorrect: totalIncorrectReviews,
        correctPercent: correctReviewsPercent,
        incorrectPercent: incorrectReviewsPercent,
      }
    };
  }, [
    completedCards,
    completedReviews,
    unfinishedReviews,
    incorrectCards,
    incorrectReviews,
  ]);

  // submit answer for the top of the queue item
  const submitAnswer = (queueItem, correct, onReviewComplete) => {
    const previous = latest.current;
    const queue = previous.queue;
    const currentIndex = queue.indexOf(queueItem);
    if (currentIndex < 0) return;

    const { id, review, reviewType } = queueItem;
    const reviewId = review.id;
    const subject = subjectsDict[review.data.subject_id];
    const isReviewCompleted = correct && (isMeaningOnlySubject(subject?.object) || previous.unfinishedReviews[reviewId]);
    const next = { ...previous };

    if (correct) {
      next.completedCards = { ...previous.completedCards, [id]: true };
      next.unfinishedReviews = { ...previous.unfinishedReviews };
      if (isReviewCompleted) {
        delete next.unfinishedReviews[reviewId];
        next.completedReviews = { ...previous.completedReviews, [reviewId]: true };
      } else {
        next.unfinishedReviews[reviewId] = true;
      }
    } else {
      next.incorrectCards = { ...previous.incorrectCards, [id]: true };
      next.incorrectReviews = { ...previous.incorrectReviews, [reviewId]: true };
      const counts = reviewType === MEANING ? 'incorrectMeanings' : 'incorrectReadings';
      next[counts] = { ...previous[counts], [reviewId]: (previous[counts][reviewId] || 0) + 1 };
    }

    // remove the current item
    const newQueue = queue.slice();
    newQueue.splice(currentIndex, 1);
    
    // if answer was incorrect, put the item back
    // into the queue randomly
    if (!correct) {
      
      // for a good experience, we want to requeue
      // an item at least two levels back. if the
      // current queue is empty (so the requeue index
      // is -1) or if it has less than 2 items, splice
      // statement will put the item to the end of the
      // array, so we don't have to check for overflows
      let requeueIndex = _.random(2, 8);

      // adjust requeue index
      if (backToBackMode) {
        const pairIndex = newQueue.findIndex(item => (
          _.get(item, 'review.id') === reviewId
        ));
        // if paired card is in deck and not at top, put them together
        // else if item would be requeued between a pair, adjust index
        if ((pairIndex !== -1) && (pairIndex !== currentIndex)) {
          requeueIndex = pairIndex;
          requeueIndex += ((reviewType === MEANING) === meaningFirst) ? 0 : 1;
        } else if ((0 < requeueIndex) && (requeueIndex < newQueue.length)) {
          const prevId = _.get(newQueue[requeueIndex-1], 'review.id');
          const nextId = _.get(newQueue[requeueIndex], 'review.id');
          if (prevId === nextId) requeueIndex += 1;
        }
      }

      // put the item back into the queue
      newQueue.splice(requeueIndex, 0, queueItem);
    }

    next.queue = newQueue;
    updateProgress(next);
    if (isReviewCompleted) {
      onReviewComplete?.({
        review,
        incorrectMeanings: next.incorrectMeanings[reviewId],
        incorrectReadings: next.incorrectReadings[reviewId],
      });
    }
    return () => {
      // Sorting preserves these maps. A later grade or session reset replaces them.
      if (latest.current.completedCards === next.completedCards && latest.current.incorrectCards === next.incorrectCards) {
        updateProgress(previous);
      }
    };
  };

  return {
    ...progress,
    stats,
    submitAnswer,
    subjectsDict,
    totalCards,
    totalReviews,
  };
};
