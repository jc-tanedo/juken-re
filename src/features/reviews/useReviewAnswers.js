import useReviewSession from './useReviewSession';
import useUndoQueue from './useUndoQueue';

export default function useReviewAnswers(reviews, subjects, { demo, submitReview, recordMistake }) {
  const { submitAnswer, ...session } = useReviewSession(reviews, subjects);

  function commit({ submission, mistake }) {
    if (mistake) recordMistake(mistake.subjectId, mistake.timestamp);
    if (submission) submitReview(submission);
  }

  const undo = useUndoQueue({ onCommit: commit });

  function submit(card, correct, { fromVoice = false } = {}) {
    if (!session.queue.includes(card)) return;
    undo.flush();

    const review = card.review;
    const subjectId = review.data.subject_id;
    const subject = session.subjectsDict[subjectId];
    const grade = {
      mistake: !correct && subjectId ? { subjectId, timestamp: Date.now() } : null,
    };
    const rollback = submitAnswer(card, correct, ({ incorrectMeanings, incorrectReadings }) => {
      grade.submission = {
        demo,
        subjectId,
        reviewId: review.id,
        srsStage: review.data.srs_stage,
        srsSystemId: review.data.spaced_repetition_system_id,
        incorrectMeanings,
        incorrectReadings,
      };
    });

    if (fromVoice) {
      commit(grade);
      return;
    }

    const label = subject?.data?.characters || subject?.data?.slug || 'Card';
    undo.enqueue(grade, `${label} (${correct ? 'Correct' : 'Missed'})`, rollback);
  }

  return { ...session, submit, undo };
}
