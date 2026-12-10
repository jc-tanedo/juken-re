import { useCallback, useEffect, useRef, useState } from 'react';
import _ from 'lodash';
import useVoiceReview from 'src/features/voice/useVoiceReview';
import usePronunciationAudio from 'src/features/audio/usePronunciationAudio';
import { ANSWER_INPUT_BOTH, ANSWER_INPUT_BUTTONS, ANSWER_INPUT_SWIPE } from 'src/common/constants';

/**
 * Coordinates the shared flashcard deck lifecycle across Reviews, Extra Study,
 * and Lesson Quizzes: voice review state, pronunciation audio, autoplay,
 * voice-capture audio suppression, and Item Info inspection.
 */
export default function useStudyDeck({
  queue = [],
  subjects = [],
  subjectsDict = {},
  demo = false,
  submit,
  speechModeId,
  autoplayAudio = false,
  preferredVoiceActorId = null,
  studyMaterials,
  overrideAudioSubject = null,
  pauseAutoplay = false,
  layout,
  skipMode,
  quickMode,
  answerInputMode = ANSWER_INPUT_BOTH,
}) {
  const [detailsSubject, setDetailsSubject] = useState(null);
  const [revealedCard, setRevealedCard] = useState(null);
  const [expandedDetails, setExpandedDetails] = useState(false);
  const deckActionsRef = useRef(null);

  const voice = useVoiceReview({
    queue,
    subjects,
    subjectsDict,
    demo,
    submit,
    mode: speechModeId,
    studySynonyms: studyMaterials?.synonymsBySubjectId,
  });

  const voiceControlsCard = voice.state.controlsCard;
  const topCard = voice.cards[0];
  const topSubject = topCard ? subjectsDict[_.get(topCard, 'review.data.subject_id')] : null;
  const manuallyRevealed = Boolean(topCard && topCard === revealedCard && !voiceControlsCard);
  const isTopRevealed = manuallyRevealed || voice.state.answerRevealed;

  useEffect(() => {
    setRevealedCard(null);
  }, [topCard, voiceControlsCard]);

  useEffect(() => {
    setExpandedDetails(false);
  }, [topCard?.id]);

  const audio = usePronunciationAudio({
    subject: overrideAudioSubject || topSubject,
    preferredVoiceActorId,
    suppressPlayback: voice.state.captureActive,
  });

  useEffect(() => {
    if (!autoplayAudio || pauseAutoplay || detailsSubject || overrideAudioSubject) return;
    if (voice.state.answerRevealed) {
      audio.play();
    }
  }, [autoplayAudio, pauseAutoplay, detailsSubject, overrideAudioSubject, voice.state.answerRevealed, topCard?.id]);

  const stopMedia = useCallback(() => {
    audio.stop();
    voice.controls.stop();
  }, [audio.stop, voice.controls]);

  const openDetails = useCallback(subject => {
    if (!subject) return;
    stopMedia();
    setDetailsSubject(subject);
  }, [stopMedia]);

  const closeDetails = useCallback(() => {
    setDetailsSubject(null);
  }, []);

  const reveal = useCallback(() => {
    if (!topCard || voiceControlsCard || manuallyRevealed) return;
    setRevealedCard(topCard);
    if (autoplayAudio && !pauseAutoplay && !detailsSubject) {
      audio.play();
    }
  }, [topCard, voiceControlsCard, manuallyRevealed, autoplayAudio, pauseAutoplay, detailsSubject, audio.play]);

  const tabletop = Boolean(layout?.isTabletop);
  const manualActive = Boolean(topCard && !voiceControlsCard);
  const buttons = answerInputMode !== ANSWER_INPUT_SWIPE;
  const showGrades = manualActive && (tabletop
    ? manuallyRevealed
    : buttons && Boolean(manuallyRevealed || (skipMode && quickMode)));
  const canGradeWithKeys = manualActive && Boolean(manuallyRevealed || skipMode);
  const manual = {
    revealed: manuallyRevealed,
    canPressCard: manualActive && Boolean(manuallyRevealed || quickMode),
    quickReveal: Boolean(quickMode),
    canGradeWithKeys,
    allowSwipe: canGradeWithKeys && answerInputMode !== ANSWER_INPUT_BUTTONS,
    showActionBar: manualActive && !tabletop && (buttons || !quickMode),
    showReveal: manualActive && !manuallyRevealed && !showGrades && Boolean(tabletop || buttons || !quickMode),
    showGrades,
    reveal,
    miss: () => deckActionsRef.current?.swipeLeft(),
    correct: () => deckActionsRef.current?.swipeRight(),
    dismiss: direction => {
      setRevealedCard(null);
      voice.manualDismiss(direction);
    },
  };

  return {
    voice,
    cards: voice.cards,
    topCard,
    topSubject,
    isTopRevealed,
    manual,
    expandedDetails,
    setExpandedDetails,
    deckActionsRef,
    voiceControlsCard,
    audio,
    detailsSubject,
    openDetails,
    closeDetails,
    stopMedia,
  };
}
