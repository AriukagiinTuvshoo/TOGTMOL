"use client";
import { StoredImage } from "@/components/ui/stored-image";
import { useMemo, useState } from "react";
import { useStudy } from "@/hooks/use-study";
import { useI18n } from "@/components/i18n/language-provider";
import { knowledgeIndex } from "@/lib/knowledge/index";
import { KnowledgeEditor } from "@/components/knowledge/editor";
import { CardReview } from "@/components/knowledge/review";
import { CompanionAvatar } from "@/components/world/companion";
import { Icon } from "@/components/ui/icon";
export function DailyKnowledge() {
  const { data, today, navigate } = useStudy(),
    { tx } = useI18n(),
    [editing, setEditing] = useState(false),
    [reviewing, setReviewing] = useState(false);
  const index = useMemo(
    () => knowledgeIndex(data.knowledge, today, data.settings),
    [data.knowledge, today, data.settings],
  );
  const inspiration = index.notes
    .filter((n) => n.kind === "note" && n.date === today)
    .sort((a, b) => b.updatedAt - a.updatedAt)[0];
  return (
    <>
      <div className="daily-knowledge-grid">
        <section className="card inspiration-card">
          <div className="section-heading">
            <div>
              <span className="eyebrow">
                {tx("ӨНӨӨДРИЙН САНАА", "TODAY'S SPARK")}
              </span>
              <h2>
                {tx("Юуг ойлгож авах вэ?", "What will you capture today?")}
              </h2>
            </div>
            <button
              className="icon-button bordered"
              aria-label={tx(
                "Өнөөдрийн зураг, тэмдэглэл нэмэх",
                "Add today's note or image",
              )}
              onClick={() => setEditing(true)}
            >
              <Icon name="plus" />
            </button>
          </div>
          {inspiration?.kind === "note" ? (
            <>
              <button
                className="inspiration-content"
                onClick={() => navigate("knowledge", inspiration.id)}
              >
                {inspiration.image ? (
                  <StoredImage
                    src={inspiration.image}
                    alt={inspiration.title}
                  />
                ) : (
                  <span className="inspiration-paper">
                    <Icon name="book" size={45} />
                  </span>
                )}
                <div>
                  <h3>{inspiration.title}</h3>
                  <p>{inspiration.body.slice(0, 220)}</p>
                </div>
              </button>
              <button
                className="text-button"
                onClick={() => navigate("knowledge", inspiration.id)}
              >
                {tx("Тэмдэглэлээ нээх →", "Open note →")}
              </button>
            </>
          ) : (
            <button
              className="inspiration-empty"
              onClick={() => setEditing(true)}
            >
              <span>＋</span>
              <strong>
                {tx("Нэг зураг. Нэг шинэ ойлголт.", "One photo. One insight.")}
              </strong>
              <p>
                {tx(
                  "Сурах хуудас, зураг эсвэл тэмдэглэлээ энд үлдээгээрэй.",
                  "Save a page snap, key takeaway, or quick study note here.",
                )}
              </p>
            </button>
          )}
        </section>
        <section className="card bondook-review-card">
          <CompanionAvatar world={data.settings.world} />
          <span className="eyebrow">
            {tx("БОНДООКИЙН БУЛАН", "BONDOOK'S CORNER")}
          </span>
          <h2>
            {index.reviewQueue.length
              ? tx(
                  "Мэдлэгээ жаахан сэргээх үү?",
                  "Ready for a quick memory refresh?",
                )
              : tx("Жижиг ойлголтоос эхэлье.", "Start with one small concept.")}
          </h2>
          <p>
            {index.reviewQueue.length
              ? tx(
                  `${index.due.length} хугацаа болсон, ${index.freshToday.length} шинэ карт таныг хүлээж байна.${index.fresh.length > index.freshToday.length ? ` (${index.fresh.length - index.freshToday.length} шинэ карт маргааш орно.)` : ""}`,
                  `${index.due.length} due and ${index.freshToday.length} new cards are waiting.${index.fresh.length > index.freshToday.length ? ` (${index.fresh.length - index.freshToday.length} more tomorrow.)` : ""}`,
                )
              : tx(
                  "Сурсан зүйлээ нэг картаар үлдээвэл дараагийн удаа эргэн санахад амар болно.",
                  "Turn one idea you learned into a flashcard to make future recall effortless.",
                )}
          </p>
          <button
            className="button primary"
            onClick={() =>
              index.reviewQueue.length
                ? setReviewing(true)
                : navigate("knowledge")
            }
          >
            {index.reviewQueue.length
              ? tx("Давтлага эхлүүлэх", "Start review")
              : tx("Мэдлэгийн сангаа нээх", "Open Knowledge Hub")}
          </button>
          <button className="text-button" onClick={() => navigate("assistant")}>
            {tx("Бондооктой ярилцах →", "Chat with Bondook →")}
          </button>
        </section>
      </div>
      {editing && (
        <KnowledgeEditor kind="note" onClose={() => setEditing(false)} />
      )}{" "}
      {reviewing && <CardReview onClose={() => setReviewing(false)} />}
    </>
  );
}
