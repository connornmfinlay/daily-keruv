import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';

import { foundationsPath, pathLessons, type Block, type Path } from '../../lib/kavanah';
import { levelFor } from '../../lib/progress';
import { civilDay } from '../../lib/time';
import { noteKey, useProgress, type LessonCompletion } from '../../state/progress';
import { useSettings } from '../../state/settings';
import { useTheme } from '../../theme/ThemeProvider';
import { JournalPrompt } from '../JournalPrompt';
import { CelebrationBurst } from './CelebrationBurst';

type Props = { lessonId: string; path?: Path };

/** Steps through a lesson's blocks one at a time, then celebrates and awards XP once. */
export function LessonPlayer({ lessonId, path = foundationsPath }: Props) {
  const { theme } = useTheme();
  const { colors } = theme;
  const { t } = useTranslation();
  const lang = useSettings((s) => s.language);
  const timeZone = useSettings((s) => s.location?.timeZone);
  const completeLesson = useProgress((s) => s.completeLesson);
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [result, setResult] = useState<LessonCompletion | null>(null);
  const he = lang === 'he';
  const dir = { writingDirection: he ? 'rtl' : 'ltr', textAlign: 'auto' } as const;

  const lesson = pathLessons(path).find((l) => l.id === lessonId);
  if (!lesson) {
    return (
      <View style={{ flex: 1, padding: theme.spacing.md, backgroundColor: colors.background }}>
        <Text style={[{ color: colors.text, fontSize: theme.font.md }, dir]}>{t('kavanah.lesson.notFound')}</Text>
      </View>
    );
  }

  if (result) return <Completion result={result} lessonId={lesson.id} day={civilDay(new Date(), timeZone)} />;

  const blocks = lesson.blocks;
  const block = blocks[step];
  const last = step === blocks.length - 1;
  const blocked = block.type === 'quiz' && answers[step] === undefined;

  const next = () => {
    if (!last) {
      setStep(step + 1);
      return;
    }
    setResult(completeLesson(path, lesson.id, civilDay(new Date(), timeZone)));
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
  };

  return (
    <ScrollView
      testID="lesson-player"
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{ padding: theme.spacing.md, gap: theme.spacing.md }}
    >
      <Text accessibilityRole="header" style={[{ color: colors.text, fontSize: theme.font.xl, fontWeight: '700' }, dir]}>
        {he ? lesson.titleHe : lesson.titleEn}
      </Text>
      <View style={{ gap: theme.spacing.xs }}>
        <Text testID="lesson-step" style={[{ color: colors.textMuted, fontSize: theme.font.sm }, dir]}>
          {t('kavanah.lesson.step', { n: step + 1, total: blocks.length })}
        </Text>
        <View style={{ height: 6, borderRadius: 3, backgroundColor: colors.border, overflow: 'hidden' }}>
          <View
            style={{ width: `${((step + 1) / blocks.length) * 100}%`, height: 6, backgroundColor: colors.accent }}
          />
        </View>
      </View>

      <BlockView
        key={step}
        block={block}
        he={he}
        noteId={noteKey(lesson.id, step)}
        answer={answers[step]}
        onAnswer={(i) => setAnswers({ ...answers, [step]: i })}
      />

      <Pressable
        testID={last ? 'lesson-finish' : 'lesson-next'}
        accessibilityRole="button"
        accessibilityState={{ disabled: blocked }}
        disabled={blocked}
        onPress={next}
        style={{
          backgroundColor: blocked ? colors.border : colors.primary,
          borderRadius: theme.radius.pill,
          paddingVertical: theme.spacing.sm + 4,
          alignItems: 'center',
        }}
      >
        <Text style={{ color: colors.primaryText, fontSize: theme.font.md, fontWeight: '700' }}>
          {t(last ? 'kavanah.lesson.finish' : 'kavanah.lesson.next')}
        </Text>
      </Pressable>
    </ScrollView>
  );
}

function Panel({ label, children, tone }: { label: string; children: ReactNode; tone?: 'gold' }) {
  const { theme } = useTheme();
  const { colors } = theme;
  return (
    <View
      style={{
        backgroundColor: tone === 'gold' ? colors.surfaceAlt : colors.surface,
        borderColor: colors.border,
        borderWidth: 1,
        borderRadius: theme.radius.md,
        padding: theme.spacing.md,
        gap: theme.spacing.sm,
      }}
    >
      <Text style={{ color: colors.accent, fontSize: theme.font.sm, fontWeight: '700', textAlign: 'auto' }}>{label}</Text>
      {children}
    </View>
  );
}

type BlockProps = {
  block: Block;
  he: boolean;
  noteId: string;
  answer: number | undefined;
  onAnswer: (i: number) => void;
};

function BlockView({ block, he, noteId, answer, onAnswer }: BlockProps) {
  const { theme } = useTheme();
  const { colors } = theme;
  const { t } = useTranslation();
  const note = useProgress((s) => s.notes[noteId] ?? '');
  const setNote = useProgress((s) => s.setNote);
  const body = { color: colors.text, fontSize: theme.font.md, lineHeight: 24 };
  const dir = { writingDirection: he ? 'rtl' : 'ltr', textAlign: 'auto' } as const;
  const rtl = { writingDirection: 'rtl', textAlign: 'auto' } as const;

  switch (block.type) {
    case 'text':
      return <Text style={[body, dir]}>{he ? block.he : block.en}</Text>;
    case 'source':
      return (
        <Panel label={`${t('kavanah.lesson.source')} · ${block.ref}`}>
          <Text style={[body, rtl, { fontSize: theme.font.lg, lineHeight: 30 }]}>{block.he}</Text>
          {!he && <Text style={[body, dir, { color: colors.textMuted }]}>{block.en}</Text>}
        </Panel>
      );
    case 'reflect':
      return (
        <Panel label={t('kavanah.lesson.reflect')}>
          <Text style={[body, dir]}>{he ? block.promptHe : block.promptEn}</Text>
          <TextInput
            testID="reflect-note"
            multiline
            value={note}
            onChangeText={(text) => setNote(noteId, text)}
            placeholder={t('kavanah.lesson.notePlaceholder')}
            placeholderTextColor={colors.textMuted}
            style={[
              body,
              dir,
              {
                minHeight: 96,
                borderColor: colors.border,
                borderWidth: 1,
                borderRadius: theme.radius.sm,
                padding: theme.spacing.sm,
                textAlignVertical: 'top',
                backgroundColor: colors.background,
              },
            ]}
          />
        </Panel>
      );
    case 'practice':
      return (
        <Panel label={t('kavanah.lesson.practice')} tone="gold">
          <Text style={[body, dir]}>{he ? block.he : block.en}</Text>
        </Panel>
      );
    case 'quiz': {
      const answered = answer !== undefined;
      return (
        <Panel label={t('kavanah.lesson.quiz')}>
          <Text style={[body, dir, { fontWeight: '600' }]}>{he ? block.questionHe : block.questionEn}</Text>
          {block.options.map((o, i) => {
            const isAnswer = i === block.answer;
            const chosen = i === answer;
            const border = answered && isAnswer ? colors.success : answered && chosen ? colors.danger : colors.border;
            return (
              <Pressable
                key={i}
                testID={`quiz-option-${i}`}
                accessibilityRole="button"
                accessibilityState={{ disabled: answered, selected: chosen }}
                disabled={answered}
                onPress={() => onAnswer(i)}
                style={{
                  borderColor: border,
                  borderWidth: answered && (isAnswer || chosen) ? 2 : 1,
                  borderRadius: theme.radius.sm,
                  padding: theme.spacing.sm,
                }}
              >
                <Text style={[body, dir]}>{he ? o.he : o.en}</Text>
              </Pressable>
            );
          })}
          {answered && (
            <View testID="quiz-feedback" style={{ gap: theme.spacing.xs }}>
              <Text
                style={[
                  { color: answer === block.answer ? colors.success : colors.danger, fontWeight: '700' },
                  dir,
                ]}
              >
                {t(answer === block.answer ? 'kavanah.lesson.correct' : 'kavanah.lesson.incorrect')}
              </Text>
              <Text style={[body, dir]}>{he ? block.explainHe : block.explainEn}</Text>
            </View>
          )}
        </Panel>
      );
    }
  }
}

function Completion({ result, lessonId, day }: { result: LessonCompletion; lessonId: string; day: string }) {
  const { theme } = useTheme();
  const { colors } = theme;
  const { t } = useTranslation();
  const he = useSettings((s) => s.language) === 'he';
  const xp = useProgress((s) => s.progress.xp);
  const level = levelFor(xp);
  const line = (text: string, testID?: string) => (
    <Text testID={testID} style={{ color: colors.text, fontSize: theme.font.md, textAlign: 'center' }}>
      {text}
    </Text>
  );

  return (
    <ScrollView
      testID="lesson-complete"
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{ alignItems: 'center', padding: theme.spacing.lg, gap: theme.spacing.md }}
    >
      <View style={{ alignItems: 'center', justifyContent: 'center' }}>
        <CelebrationBurst />
        <View style={{ position: 'absolute', alignItems: 'center' }}>
          <Text style={{ color: colors.accent, fontSize: theme.font.xxl, fontWeight: '800' }} testID="lesson-xp">
            {t('kavanah.complete.xp', { xp: result.gained })}
          </Text>
        </View>
      </View>
      <Text accessibilityRole="header" style={{ color: colors.text, fontSize: theme.font.xl, fontWeight: '700' }}>
        {t('kavanah.complete.title')}
      </Text>
      {result.alreadyCompleted && line(t('kavanah.complete.review'), 'lesson-review')}
      {result.unitCompleted && line(t('kavanah.complete.unitDone'))}
      {result.levelUp
        ? line(t('kavanah.complete.levelUp', { name: he ? result.levelUp.name.he : result.levelUp.name.en }))
        : line(t('kavanah.complete.level', { name: he ? level.name.he : level.name.en }))}
      {result.newBadges.map((b) => (
        <View key={b.id}>{line(t('kavanah.complete.badge', { name: he ? b.name.he : b.name.en }))}</View>
      ))}
      <JournalPrompt kind="kavanah" refId={lessonId} day={day} />
      <Pressable
        testID="lesson-back"
        accessibilityRole="button"
        onPress={() => (router.canGoBack() ? router.back() : router.replace('/kavanah'))}
        style={{
          backgroundColor: colors.primary,
          borderRadius: theme.radius.pill,
          paddingVertical: theme.spacing.sm + 4,
          paddingHorizontal: theme.spacing.xl,
        }}
      >
        <Text style={{ color: colors.primaryText, fontSize: theme.font.md, fontWeight: '700' }}>
          {t('kavanah.lesson.back')}
        </Text>
      </Pressable>
    </ScrollView>
  );
}
