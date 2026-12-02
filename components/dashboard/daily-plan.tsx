"use client";
import { useState } from "react";
import { useStudy } from "@/hooks/use-study";
import { useI18n } from "@/components/i18n/language-provider";
import { actions } from "@/lib/persistence/actions";
import { dateLabel } from "@/lib/calculations/dates";
import { Empty, Progress, SectionTitle } from "@/components/ui/common";
import { Icon } from "@/components/ui/icon";
import { TaskForm } from "./task-form";
import { nextTask } from "@/lib/world/milestones";
export function DailyPlan() {
  const { data, store, run, index, today, navigate } = useStudy(),
    { language, tx } = useI18n(),
    [date, setDate] = useState(today),
    [adding, setAdding] = useState(false),
    [editing, setEditing] = useState<string | null>(null);
  const tasks = data.tasks
      .filter((t) => !t.deletedAt && t.date === date)
      .sort(
        (a, b) =>
          (a.startTime ?? "99:99").localeCompare(b.startTime ?? "99:99") ||
          a.createdAt - b.createdAt,
      ),
    completed = tasks.filter((t) => t.completed).length,
    next = nextTask(tasks, today);
  const startTask = async (t: (typeof tasks)[number]) => {
    if (data.activeTimer) {
      navigate("focus");
      return;
    }
    if (
      await run(() =>
        store.mutate(
          actions.start(
            t.subjectId,
            "pomodoro",
            "focus",
            Math.min(240, t.minutes),
            t.id,
          ),
        ),
      )
    )
      navigate("focus");
  };
  return (
    <section className="card">
      <SectionTitle
        title={tx("Миний төлөвлөгөө", "My Daily Plan")}
        subtitle={
          tasks.length
            ? tx(
                `${completed}/${tasks.length} алхам биелсэн · ${tasks.reduce((n, t) => n + t.minutes, 0)} минут`,
                `${completed}/${tasks.length} steps done · ${tasks.reduce((n, t) => n + t.minutes, 0)} min`,
              )
            : tx(
                "Өөртөө тохирсон жижиг алхам төлөвлө.",
                "Plan one small step that fits your pace.",
              )
        }
        action={
          <button
            className="icon-button bordered"
            aria-label={tx("Төлөвлөгөө нэмэх", "Add study step")}
            onClick={() => setAdding(true)}
          >
            <Icon name="plus" />
          </button>
        }
      />
      <div className="plan-date">
        <span>
          {language === "en" && date === today
            ? "Today"
            : dateLabel(date, today)}
        </span>
        <input
          aria-label={tx("Төлөвлөгөөний өдөр", "Plan date")}
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
        />
      </div>
      {tasks.length > 0 && (
        <Progress
          value={(completed / tasks.length) * 100}
          label={tx("Төлөвлөгөөний биелэлт", "Daily plan progress")}
        />
      )}
      <div className="task-list">
        {tasks.map((t) => (
          <div
            className={`task-row ${t.completed ? "completed" : ""}`}
            key={t.id}
          >
            <input
              type="checkbox"
              checked={t.completed}
              aria-label={tx(`${t.title} биелсэн`, `Mark ${t.title} done`)}
              onChange={() => run(() => store.mutate(actions.toggleTask(t.id)))}
            />
            <div>
              <strong>{t.title}</strong>
              <span>
                {index.subjects.get(t.subjectId)?.name} ·{" "}
                {tx(`${t.minutes}м`, `${t.minutes}m`)}
                {t.startTime ? ` · ${t.startTime}` : ""}
              </span>
            </div>
            <div className="task-actions">
              {!t.completed && (
                <button
                  className="icon-button"
                  aria-label={tx(`${t.title} эхлүүлэх`, `Start ${t.title}`)}
                  onClick={() => startTask(t)}
                >
                  <Icon name="play" size={17} />
                </button>
              )}
              <button
                className="icon-button subtle"
                aria-label={tx(`${t.title} засах`, `Edit ${t.title}`)}
                onClick={() => setEditing(t.id)}
              >
                <Icon name="edit" size={16} />
              </button>
              <button
                className="icon-button subtle"
                aria-label={tx(`${t.title} устгах`, `Delete ${t.title}`)}
                onClick={() =>
                  run(
                    () => store.mutate(actions.deleteTask(t.id)),
                    tx(
                      "Төлөвлөгөөг хогийн сав руу шилжүүллээ.",
                      "Moved step to trash.",
                    ),
                  )
                }
              >
                <Icon name="close" size={16} />
              </button>
            </div>
          </div>
        ))}
      </div>
      {next && (
        <button
          className="button primary next-task-button"
          onClick={() => startTask(next)}
        >
          <Icon name="play" size={17} />
          {data.activeTimer
            ? tx("Ажиллаж буй цаг руу", "Open active timer")
            : tx("Дараагийн алхмаа эхлүүлэх", "Start next step")}
        </button>
      )}
      {!tasks.length && (
        <Empty
          title={tx("Энэ өдөр таны хэмнэлээр", "Today moves at your rhythm")}
          description={tx(
            "Нэг хичээл, нэг жижиг зорилго байхад хангалттай.",
            "One subject and one small step is plenty.",
          )}
          action={
            <button className="button small" onClick={() => setAdding(true)}>
              {tx("Алхам нэмэх", "Add step")}
            </button>
          }
        />
      )}{" "}
      {adding && <TaskForm date={date} onClose={() => setAdding(false)} />}
      {editing && (
        <TaskForm
          key={editing}
          date={date}
          task={data.tasks.find((t) => t.id === editing)}
          onClose={() => setEditing(null)}
        />
      )}
    </section>
  );
}
