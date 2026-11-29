import React, { useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import _ from 'lodash';
import { Animated, Easing, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import theme from 'src/common/theme';
import useColorScheme from 'src/hooks/useColorScheme';
import Button from 'src/components/Button/Button';
import TextWithMarkups from 'src/components/TextWithMarkups/TextWithMarkups';
import SubjectDetails from 'src/components/SubjectDetails/SubjectDetails';
import VoicePanel from 'src/features/voice/VoicePanel';
import extractSubject from 'src/utils/extractSubject';
import { READING, TERMINOLOGY } from 'src/common/constants';

const BLUR_RADIUS = 8;
const UNBLUR_DURATION_MS = 240;
const supportsNativeBlur = () => (
  Platform.OS === 'web' ||
  Platform.OS === 'ios' ||
  (Platform.OS === 'android' && Number(Platform.Version) >= 31)
);

/**
 * Companion study pane for unfolded wide screens (live mnemonics, audio, and item details
 * beside the flashcard deck) and bottom-half controls for half-folded Tabletop Mode.
 */
const StudyCompanionPane = ({
  topCard,
  subject,
  studyMaterial,
  subjectsById = {},
  synonyms = [],
  token,
  isRevealed = false,
  expandedDetails = false,
  onToggleExpandedDetails,
  onOpenDetailsModal,
  audio,
  voice,
  voiceControlsCard = false,
  speechModeLabel,
  onOpenVoiceSettings,
  deckActionsRef,
  progressSlot,
  isTabletop = false,
  onSaveStudyMaterial,
}) => {
  const scheme = useColorScheme();
  const colors = theme[scheme];

  const cardKey = topCard?.id ?? subject?.id ?? 'none';
  const revealAnim = useRef(new Animated.Value(isRevealed ? 1 : 0)).current;
  const prevStateRef = useRef({ cardKey, isRevealed });
  const [blurMounted, setBlurMounted] = useState(!isRevealed);

  useEffect(() => {
    const prev = prevStateRef.current;
    prevStateRef.current = { cardKey, isRevealed };

    if (!isRevealed || prev.cardKey !== cardKey) {
      revealAnim.stopAnimation();
      revealAnim.setValue(isRevealed ? 1 : 0);
      setBlurMounted(!isRevealed);
      return undefined;
    }

    if (!prev.isRevealed && isRevealed) {
      let cancelled = false;
      setBlurMounted(mounted => (mounted ? mounted : true));
      revealAnim.setValue(0);
      // Crossfade a static native GPU blur layer rather than animating blur radius per frame.
      const animation = Animated.timing(revealAnim, {
        toValue: 1,
        duration: UNBLUR_DURATION_MS,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      });
      animation.start(({ finished }) => {
        if (finished && !cancelled) {
          setBlurMounted(false);
        }
      });
      return () => {
        cancelled = true;
        animation.stop();
      };
    }

    return undefined;
  }, [cardKey, isRevealed, revealAnim]);

  const reviewType = topCard?.reviewType;
  const subjectType = _.get(subject, 'object');
  const subjectLevel = _.get(subject, 'data.level');
  const subjectTheme = theme.subjectColors[scheme]?.[subjectType];
  const isReading = reviewType === READING;
  const extracted = subject && reviewType ? extractSubject(subject, reviewType) : null;
  const mnemonic = isReading
    ? _.get(subject, 'data.reading_mnemonic')
    : _.get(subject, 'data.meaning_mnemonic');
  const hint = isReading
    ? _.get(subject, 'data.reading_hint')
    : _.get(subject, 'data.meaning_hint');

  const voicePanel = Platform.OS === 'android' ? (
    <VoicePanel
      state={voice.state}
      session={voice.session}
      colors={colors}
      engineLabel={speechModeLabel}
      onOpenVoiceSettings={onOpenVoiceSettings}
    />
  ) : null;

  if (isTabletop) {
    return (
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.tabletopContent}
        showsVerticalScrollIndicator={false}
      >
        {voicePanel}

        {!voiceControlsCard && (
          <View style={[styles.card, { backgroundColor: colors.surfaceContainerLow, borderColor: colors.outlineVariant }]}>
            {!isRevealed ? (
              <Button
                variant="filled"
                text="Reveal Answer"
                iconLeft={<MaterialIcons name="visibility" size={18} color={colors.onPrimary} />}
                onPress={() => deckActionsRef?.current?.reveal?.()}
              />
            ) : (
              <>
                <View style={styles.tabletopActions}>
                  <Button
                    variant="outlined"
                    text="Missed"
                    style={[styles.splitBtn, { borderColor: colors.error }]}
                    textStyle={{ color: colors.error }}
                    iconLeft={<MaterialIcons name="close" size={18} color={colors.error} />}
                    onPress={() => deckActionsRef?.current?.swipeLeft?.()}
                  />
                  <Button
                    variant="filled"
                    text="Correct"
                    style={styles.splitBtn}
                    iconLeft={<MaterialIcons name="check" size={18} color={colors.onPrimary} />}
                    onPress={() => deckActionsRef?.current?.swipeRight?.()}
                  />
                </View>

                {(audio?.clips?.length > 0 || subject) && (
                  <View style={styles.chipRow}>
                    {audio?.clips?.length > 0 && (
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel="Play pronunciation"
                        onPress={() => audio.play?.()}
                        style={[
                          styles.assistChip,
                          {
                            backgroundColor: audio.playing ? colors.primary : colors.surfaceContainerHigh,
                            borderColor: colors.outlineVariant,
                          },
                        ]}
                      >
                        <MaterialIcons
                          name={audio.playing ? 'graphic-eq' : 'volume-up'}
                          size={16}
                          color={audio.playing ? colors.onPrimary : colors.primary}
                        />
                        <Text
                          style={[
                            theme.type.labelMedium,
                            { color: audio.playing ? colors.onPrimary : colors.onSurface },
                          ]}
                        >
                          Listen
                        </Text>
                      </Pressable>
                    )}
                    {subject && onOpenDetailsModal && (
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel="Item info"
                        onPress={() => onOpenDetailsModal(subject)}
                        style={[
                          styles.assistChip,
                          { backgroundColor: colors.surfaceContainerHigh, borderColor: colors.outlineVariant },
                        ]}
                      >
                        <MaterialIcons name="info-outline" size={16} color={colors.primary} />
                        <Text style={[theme.type.labelMedium, { color: colors.onSurface }]}>
                          Item info
                        </Text>
                      </Pressable>
                    )}
                  </View>
                )}
              </>
            )}
          </View>
        )}

        {progressSlot}
      </ScrollView>
    );
  }

  const renderCompanionBody = interactive => (
    <>
      {!!extracted?.answer && (
        <View style={styles.answerBlock}>
          <Text style={[theme.type.headlineSmall, { color: colors.onSurface }]}>
            {extracted.answer}
          </Text>
          {!isReading && synonyms.length > 0 && (
            <Text style={[theme.type.bodySmall, { color: colors.onSurfaceVariant }]}>
              {`Synonyms: ${synonyms.join(', ')}`}
            </Text>
          )}
        </View>
      )}

      {audio?.clips?.length > 0 && (
        <View style={styles.chipRow}>
          {audio.clips.map(clip => {
            const active = interactive && audio.playingUrl === clip.url;
            const ClipTag = interactive ? Pressable : View;
            return (
              <ClipTag
                key={clip.url}
                {...(interactive ? {
                  accessibilityRole: 'button',
                  accessibilityLabel: `Play pronunciation by ${clip.voiceActorName}`,
                  onPress: () => audio.play?.(clip),
                } : {})}
                style={[
                  styles.assistChip,
                  {
                    backgroundColor: active ? colors.primary : colors.primaryContainer,
                    borderColor: active ? colors.primary : colors.outlineVariant,
                  },
                ]}
              >
                <MaterialIcons
                  name={active ? 'graphic-eq' : 'volume-up'}
                  size={16}
                  color={active ? colors.onPrimary : colors.onPrimaryContainer}
                />
                <Text
                  style={[
                    theme.type.labelMedium,
                    { color: active ? colors.onPrimary : colors.onPrimaryContainer },
                  ]}
                >
                  {clip.voiceActorName}
                </Text>
              </ClipTag>
            );
          })}
        </View>
      )}

      {(!!mnemonic || !!hint) && (
        <View style={[styles.mnemonicBox, { backgroundColor: colors.surfaceContainerHigh }]}>
          <Text style={[theme.type.labelMedium, { color: colors.onSurfaceVariant }]}>
            {isReading ? 'Reading mnemonic' : 'Meaning mnemonic'}
          </Text>
          {!!mnemonic && <TextWithMarkups text={mnemonic} />}
          {!!hint && <TextWithMarkups text={hint} />}
        </View>
      )}
    </>
  );

  return (
    <View style={styles.widePane}>
      {expandedDetails && isRevealed && subject ? (
        <View
          style={[
            styles.card,
            styles.companionCardFill,
            { backgroundColor: colors.surfaceContainerLow, borderColor: colors.outlineVariant },
          ]}
        >
          <View style={[styles.headerRowBetween, styles.expandedCardHeader]}>
            <Text accessibilityRole="header" style={[theme.type.titleMedium, { color: colors.onSurface }]}>
              Item info
            </Text>
            <Button
              variant="tonal"
              text="Compact view"
              style={styles.compactBtn}
              onPress={() => onToggleExpandedDetails?.(false)}
            />
          </View>
          <ScrollView
            style={styles.cardScroll}
            contentContainerStyle={styles.expandedScrollContent}
            showsVerticalScrollIndicator={false}
          >
            <SubjectDetails
              subject={subject}
              studyMaterial={studyMaterial}
              subjectsById={subjectsById}
              token={token}
              audioClips={audio?.clips || []}
              playingAudioUrl={audio?.playingUrl || null}
              onPlayAudio={clip => audio?.play?.(clip)}
              onSaveStudyMaterial={onSaveStudyMaterial}
              style={styles.embeddedDetails}
            />
          </ScrollView>
        </View>
      ) : (
        <View
          style={[
            styles.card,
            styles.companionCardFill,
            { backgroundColor: colors.surfaceContainerLow, borderColor: colors.outlineVariant },
          ]}
        >
          <View style={[styles.headerRowBetween, styles.cardHeader]}>
            <View style={styles.headerRow}>
              {subjectType && (
                <View style={[styles.badge, { backgroundColor: subjectTheme?.container ?? colors.secondaryContainer }]}>
                  <Text
                    textBreakStrategy="simple"
                    style={[theme.type.labelMedium, { color: subjectTheme?.foreground ?? colors.onSecondaryContainer }]}
                  >
                    {TERMINOLOGY[subjectType] || subjectType}
                  </Text>
                </View>
              )}
              {subjectLevel != null && (
                <View style={[styles.badge, { backgroundColor: colors.surfaceContainerHigh }]}>
                  <Text
                    textBreakStrategy="simple"
                    style={[theme.type.labelMedium, { color: colors.onSurfaceVariant }]}
                  >
                    {`Level ${subjectLevel}`}
                  </Text>
                </View>
              )}
              {!isRevealed && reviewType && (
                <View style={[styles.badge, { backgroundColor: colors.surfaceContainerHigh }]}>
                  <Text
                    textBreakStrategy="simple"
                    style={[theme.type.labelMedium, { color: colors.onSurfaceVariant }]}
                  >
                    {extracted?.readingTypeLabel
                      ? `${TERMINOLOGY[reviewType]} · ${extracted.readingTypeLabel}`
                      : TERMINOLOGY[reviewType] || reviewType}
                  </Text>
                </View>
              )}
            </View>
            {isRevealed && subject && (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Full item info"
                onPress={() => onToggleExpandedDetails?.(true)}
                style={[
                  styles.assistChip,
                  { backgroundColor: colors.surfaceContainerHigh, borderColor: colors.outlineVariant },
                ]}
              >
                <MaterialIcons name="info-outline" size={16} color={colors.primary} />
                <Text style={[theme.type.labelMedium, { color: colors.onSurface }]}>
                  Item info
                </Text>
              </Pressable>
            )}
          </View>

          <ScrollView
            style={styles.cardScroll}
            contentContainerStyle={styles.cardScrollContent}
            scrollEnabled={isRevealed}
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.spoilerContainer}>
              <Animated.View
                pointerEvents={isRevealed ? 'auto' : 'none'}
                accessibilityElementsHidden={!isRevealed}
                importantForAccessibility={isRevealed ? 'auto' : 'no-hide-descendants'}
                style={[
                  styles.bodyStack,
                  {
                    opacity: revealAnim,
                    transform: [
                      {
                        scale: revealAnim.interpolate({
                          inputRange: [0, 1],
                          outputRange: [0.985, 1],
                        }),
                      },
                    ],
                  },
                ]}
              >
                {renderCompanionBody(isRevealed)}
              </Animated.View>

              {blurMounted && (
                <Animated.View
                  pointerEvents="none"
                  accessibilityElementsHidden
                  importantForAccessibility="no-hide-descendants"
                  renderToHardwareTextureAndroid
                  shouldRasterizeIOS
                  style={[
                    styles.blurOverlay,
                    {
                      opacity: revealAnim.interpolate({
                        inputRange: [0, 1],
                        outputRange: [1, 0],
                      }),
                    },
                  ]}
                >
                  {supportsNativeBlur() ? (
                    <View
                      style={[
                        styles.bodyStack,
                        styles.blurredContent,
                        {
                          filter: Platform.OS === 'web'
                            ? `blur(${BLUR_RADIUS}px)`
                            : [{ blur: BLUR_RADIUS }],
                        },
                      ]}
                    >
                      {renderCompanionBody(false)}
                    </View>
                  ) : (
                    <View style={[styles.fallbackScrim, { backgroundColor: colors.surfaceContainerHigh }]}>
                      <MaterialIcons name="visibility-off" size={22} color={colors.onSurfaceVariant} />
                      <Text style={[theme.type.labelMedium, { color: colors.onSurfaceVariant }]}>
                        Reveal card to view
                      </Text>
                    </View>
                  )}
                </Animated.View>
              )}
            </View>
          </ScrollView>
        </View>
      )}

      {voicePanel}
      {progressSlot && <View style={styles.progressSlotWrap}>{progressSlot}</View>}
    </View>
  );
};

StudyCompanionPane.propTypes = {
  topCard: PropTypes.object,
  subject: PropTypes.object,
  studyMaterial: PropTypes.object,
  subjectsById: PropTypes.object,
  synonyms: PropTypes.array,
  token: PropTypes.string,
  isRevealed: PropTypes.bool,
  expandedDetails: PropTypes.bool,
  onToggleExpandedDetails: PropTypes.func,
  onOpenDetailsModal: PropTypes.func,
  audio: PropTypes.object,
  voice: PropTypes.object.isRequired,
  voiceControlsCard: PropTypes.bool,
  speechModeLabel: PropTypes.string,
  onOpenVoiceSettings: PropTypes.func,
  deckActionsRef: PropTypes.object,
  progressSlot: PropTypes.node,
  isTabletop: PropTypes.bool,
  onSaveStudyMaterial: PropTypes.func,
};

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
    width: '100%',
  },
  widePane: {
    flex: 1,
    width: '100%',
    minHeight: 0,
  },
  tabletopContent: {
    gap: 10,
    paddingBottom: 8,
  },
  card: {
    width: '100%',
    padding: 16,
    borderRadius: theme.shape.extraLarge,
    borderWidth: 1,
    gap: 10,
  },
  companionCardFill: {
    flex: 1,
    minHeight: 0,
    padding: 0,
    gap: 0,
    overflow: 'hidden',
  },
  cardHeader: {
    flexShrink: 0,
    paddingHorizontal: 22,
    paddingTop: 18,
    paddingBottom: 0,
    minHeight: 50,
  },
  expandedCardHeader: {
    flexShrink: 0,
    paddingHorizontal: 22,
    paddingTop: 18,
    paddingBottom: 10,
  },
  cardScroll: {
    flex: 1,
  },
  cardScrollContent: {
    flexGrow: 1,
  },
  expandedScrollContent: {
    flexGrow: 1,
    paddingHorizontal: 22,
    paddingBottom: 20,
  },
  spoilerContainer: {
    position: 'relative',
    flexGrow: 1,
    minHeight: 160,
  },
  progressSlotWrap: {
    width: '100%',
    marginTop: 10,
    flexShrink: 0,
  },
  bodyStack: {
    gap: 10,
    paddingHorizontal: 22,
    paddingTop: 22,
    paddingBottom: 28,
  },
  blurOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  blurredContent: {
    flexGrow: 1,
    opacity: 0.78,
  },
  fallbackScrim: {
    flex: 1,
    marginHorizontal: 22,
    marginTop: 16,
    marginBottom: 22,
    borderRadius: theme.shape.large,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    padding: 16,
  },
  headerRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
  },
  headerRowBetween: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: theme.shape.full,
  },
  answerBlock: {
    gap: 4,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  assistChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: theme.shape.full,
    borderWidth: 1,
  },
  mnemonicBox: {
    padding: 12,
    borderRadius: theme.shape.large,
    gap: 6,
  },
  compactBtn: {
    width: 'auto',
    minHeight: 36,
    paddingHorizontal: 14,
  },
  embeddedDetails: {
    paddingHorizontal: 0,
    paddingBottom: 0,
  },
  tabletopActions: {
    flexDirection: 'row',
    gap: 10,
  },
  splitBtn: {
    flex: 1,
  },
});

export default StudyCompanionPane;
