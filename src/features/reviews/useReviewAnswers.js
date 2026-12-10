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
    let completion;
    const rollback = submitAnswer(card, correct, result => { completion = result; });
    if (!rollback) return;

    const review = card.review;
    const subjectId = review.data.subject_id;
    const subject = session.subjectsDict[subjectId];
    const grade = {
      mistake: !correct && subjectId ? { subjectId, timestamp: Date.now() } : null,
    };
    if (completion) {
      grade.submission = {
        demo,
        subjectId,
        reviewId: review.id,
        srsStage: review.data.srs_stage,
        srsSystemId: review.data.spaced_repetition_system_id,
        incorrectMeanings: completion.incorrectMeanings,
        incorrectReadings: completion.incorrectReadings,
      };
    }

    if (fromVoice) {
      undo.flush();
      commit(grade);
      return;
    }

    const label = subject?.data?.characters || subject?.data?.slug || 'Card';
    undo.enqueue(grade, `${label} (${correct ? 'Correct' : 'Missed'})`, rollback);
  }

  return { ...session, submit, undo };
}
