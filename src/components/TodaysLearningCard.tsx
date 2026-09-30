import { router } from "expo-router";
import { useTranslation } from "react-i18next";
import { Pressable } from "react-native";

import { bookUnits, booksFor } from "../content/books";
import { currentPath, nextLesson } from "../lib/kavanah";
import { useProgress } from "../state/progress";
import { START, useReading } from "../state/reading";
import { useSettings } from "../state/settings";
import { Card, CardText } from "./Card";

/** Home card: the next bite-sized reading and the next kavanah lesson. Reads local state only. */
export function TodaysLearningCard() {
  const { t } = useTranslation();
  const lang = useSettings((s) => s.language);
  const tradition = useSettings((s) => s.tradition);
  const pathId = useSettings((s) => s.kavanahPathId);
  const completed = useProgress((s) => s.completedLessons);
  const positions = useReading((s) => s.positions);
  const lastBookId = useReading((s) => s.lastBookId);
  const he = lang === "he";

  const books = booksFor(tradition);
  const book = books.find((b) => b.id === lastBookId) ?? books[0];
  const unit = book
    ? bookUnits(book)[(positions[book.id] ?? START).unitIndex]
    : undefined;

  const path = currentPath(pathId, completed);
  const lesson = nextLesson(path, completed);

  return (
    <Card title={t("home.learning.title")} testID="todays-learning-card">
      {book && unit ? (
        <Pressable
          testID="learning-reading-row"
          accessibilityRole="button"
          onPress={() =>
            router.push({
              pathname: "/learn/[bookId]",
              params: { bookId: book.id },
            })
          }
        >
          <CardText muted>{t("home.learning.reading")}</CardText>
          <CardText strong>
            {he ? book.titleHe : book.titleEn},{" "}
            {he ? unit.labelHe : unit.labelEn}
          </CardText>
        </Pressable>
      ) : null}
      {lesson ? (
        <Pressable
          testID="learning-kavanah-row"
          accessibilityRole="button"
          onPress={() =>
            router.push({
              pathname: "/kavanah/[lessonId]",
              params: { lessonId: lesson.id },
            })
          }
        >
          <CardText muted>{t("home.learning.kavanah")}</CardText>
          <CardText strong>
            {he ? lesson.titleHe : lesson.titleEn} (
            {t("kavanah.minutes", { count: lesson.minutes })})
          </CardText>
        </Pressable>
      ) : (
        <Pressable
          testID="learning-kavanah-done"
          accessibilityRole="button"
          onPress={() => router.push("/kavanah")}
        >
          <CardText muted>{t("home.learning.kavanah")}</CardText>
          <CardText strong>{t("home.learning.allDone")}</CardText>
        </Pressable>
      )}
    </Card>
  );
}
