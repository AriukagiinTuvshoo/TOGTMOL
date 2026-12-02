"use client";
import { useState } from "react";
import { useStudy } from "@/hooks/use-study";
import { useI18n } from "@/components/i18n/language-provider";
import { actions } from "@/lib/persistence/actions";
import { goalDetails } from "@/lib/world/milestones";
import type { DailyTask } from "@/types/study";
import { Empty, Modal, SubjectSelect } from "@/components/ui/common";

export function TaskForm({
  date,
  task,
  onClose,
}: {
  date: string;
  task?: DailyTask;
  onClose: () => void;
}) {
  const { data, store, run, navigate } = useStudy();
  const { tx } = useI18n();
  const [initial] = useState(task);
  const [subject, setSubject] = useState(
    task?.subjectId ??
      data.subjects.find((s) => !s.deletedAt && !s.archived)?.id ??
      "",
  );
  const [title, setTitle] = useState(task?.title ?? ""),
    [minutes, setMinutes] = useState(task?.minutes ?? 25),
    [day, setDay] = useState(task?.date ?? date),
    [startTime, setTime] = useState(task?.startTime ?? ""),
    [goalId, setGoal] = useState(task?.goalId ?? ""),
    [milestoneId, setMilestone] = useState(
      typeof task?.extras.milestoneId === "string"
        ? task.extras.milestoneId
        : "",
    ),
    [busy, setBusy] = useState(false);
  const goals = data.studyGoals.filter(
    (g) => !g.deletedAt && g.subjectId === subject,
  );
  const goal = goals.find((g) => g.id === goalId);
  const milestones = goal ? goalDetails(goal).milestones : [];
  return (
    <Modal
      title={
        task
          ? tx("Алхам засах", "Edit step")
          : tx("Жижиг алхам төлөвлөх", "Plan a small step")
      }
      onClose={onClose}
    >
      {!data.subjects.some((s) => !s.deletedAt) ? (
        <Empty
          title={tx("Эхлээд хичээл нэмнэ үү", "Add a subject first")}
          description={tx(
            "Төлөвлөгөөг хичээлтэй холбоно.",
            "Each planned step connects to a subject.",
          )}
          action={
            <button
              className="button primary"
              onClick={() => {
                onClose();
                navigate("subjects");
              }}
            >
              {tx("Хичээл нэмэх", "Add subject")}
            </button>
          }
        />
      ) : (
        <form
          className="form-stack"
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            const patch = {
              title,
              date: day,
              minutes,
              startTime: startTime || null,
              milestoneId: milestoneId || null,
            };
            if (
              await run(
                () =>
                  store.mutate(
                    initial
                      ? actions.editTask(initial.id, initial.updatedAt, patch)
                      : actions.addTask({
                          ...patch,
                          subjectId: subject,
                          goalId: goalId || null,
                        }),
                  ),
                initial
                  ? tx("Алхам шинэчлэгдлээ.", "Step updated.")
                  : tx("Төлөвлөгөө нэмэгдлээ.", "Step added."),
              )
            )
              onClose();
            setBusy(false);
          }}
        >
          {!task && (
            <label>
              {tx("Хичээл", "Subject")}
              <SubjectSelect
                value={subject}
                onChange={(id) => {
                  setSubject(id);
                  setGoal("");
                  setMilestone("");
                }}
                required
              />
            </label>
          )}
          <label>
            {tx("Юу хийх вэ?", "What will you work on?")}
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={tx(
                "Жишээ: 10 шинэ үг давтах",
                "e.g. Review 10 new words",
              )}
              required
              maxLength={200}
            />
          </label>
          <div className="form-grid">
            <label>
              {tx("Өдөр", "Date")}
              <input
                type="date"
                required
                value={day}
                onChange={(e) => setDay(e.target.value)}
              />
            </label>
            <label>
              {tx("Минут", "Minutes")}
              <input
                type="number"
                min={1}
                max={1440}
                value={minutes}
                onChange={(e) => setMinutes(Number(e.target.value))}
                required
              />
            </label>
            <label>
              {tx("Эхлэх цаг (заавал биш)", "Start time (optional)")}
              <input
                type="time"
                value={startTime}
                onChange={(e) => setTime(e.target.value)}
              />
            </label>
          </div>
          {!task && goals.length > 0 && (
            <label>
              {tx("Зорилготой холбох", "Link to goal")}
              <select
                value={goalId}
                onChange={(e) => {
                  setGoal(e.target.value);
                  setMilestone("");
                }}
              >
                <option value="">
                  {tx("Бие даасан алхам", "Standalone step")}
                </option>
                {goals.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.title}
                  </option>
                ))}
              </select>
            </label>
          )}
          {milestones.length > 0 && (
            <label>
              {tx("Үе шат", "Milestone")}
              <select
                value={milestoneId}
                onChange={(e) => setMilestone(e.target.value)}
              >
                <option value="">
                  {tx("Үе шат сонгохгүй", "No milestone")}
                </option>
                {milestones.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.title}
                  </option>
                ))}
              </select>
            </label>
          )}
          <button className="button primary" disabled={busy}>
            {task
              ? tx("Алхам хадгалах", "Save step")
              : tx("Төлөвлөх", "Add to plan")}
          </button>
        </form>
      )}
    </Modal>
  );
}
