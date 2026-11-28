"use client";
import { useEffect, useState } from "react";
import { useStudy, useStoreState } from "@/hooks/use-study";
import { useAccount } from "@/hooks/use-account";
import { Modal, downloadJson } from "@/components/ui/common";
import { Icon } from "@/components/ui/icon";
import { DataSettings } from "./settings";
import { useI18n } from "@/components/i18n/language-provider";
import { clearGeminiConfig } from "@/lib/assistant/gemini";
export function PrivacyCenter() {
  const { data, store, run, navigate } = useStudy(),
    { language } = useI18n(),
    { namespace, busy } = useStoreState(),
    account = useAccount();
  const [backup, setBackup] = useState<number | null>(null),
    [synced, setSynced] = useState<number | null>(null),
    [deleting, setDeleting] = useState(false),
    [confirmation, setConfirmation] = useState(""),
    [working, setWorking] = useState(false);
  const [localReset, setLocalReset] = useState(false),
    [localConfirmation, setLocalConfirmation] = useState("");
  useEffect(() => {
    let active = true;
    void Promise.all([
      store.repository.backups(namespace),
      account.user
        ? store.repository.metadata<number>(`last-sync:${account.user.id}`)
        : Promise.resolve(null),
    ])
      .then(([backups, sync]) => {
        if (active) {
          setBackup(backups[0]?.createdAt ?? null);
          setSynced(sync);
        }
      })
      .catch(store.reportError);
    return () => {
      active = false;
    };
  }, [store, namespace, account.user]);
  const ai = data.settings.extras.aiEnabled === true;
  return (
    <div className="privacy-page">
      <section className="privacy-overview">
        <div className="privacy-header card">
          <div>
            <span className="eyebrow">
              {language === "en" ? "PRIVACY · DATA" : "НУУЦЛАЛ · ӨГӨГДӨЛ"}
            </span>
            <h1>
              {language === "en"
                ? "Your data. Your control."
                : "Таны өгөгдөл. Таны хяналт."}
            </h1>
            <p>
              {language === "en"
                ? "See where your data is stored, what is synced, and how to manage backups in one place."
                : "Өгөгдөл хаана хадгалагдаж байгаа, юу синк хийгдэж байгаа болон нөөцөө хэрхэн удирдахыг нэг дороос харна."}
            </p>
          </div>
          <div className="privacy-status-orb" aria-hidden="true">
            <span>{language === "en" ? "LOCKED" : "ХАМГААЛСАН"}</span>
            <strong>∞</strong>
            <small>{language === "en" ? "Your data" : "Өөрийн өгөгдөл"}</small>
          </div>
        </div>
        <section className="card privacy-status-card">
          <div className="privacy-section-head">
            <div>
              <span className="eyebrow">
                {language === "en" ? "DATA STATUS" : "ӨГӨГДЛИЙН ТӨЛӨВ"}
              </span>
              <h2>
                {language === "en"
                  ? "Current storage status"
                  : "Одоогийн хадгалалтын төлөв"}
              </h2>
            </div>
            <span
              className={
                account.syncEnabled ? "privacy-chip on" : "privacy-chip"
              }
            >
              {account.syncEnabled
                ? language === "en"
                  ? "SYNC ON"
                  : "СИНК АСААЛТТАЙ"
                : language === "en"
                  ? "LOCAL MODE"
                  : "ЛОКАЛ ГОРИМ"}
            </span>
          </div>
          <dl className="detail-list privacy-details">
            <div>
              <dt>
                {language === "en" ? "Stored here" : "Энд хадгалагдаж буй зүйл"}
              </dt>
              <dd>
                {data.sessions.filter((s) => !s.deletedAt).length} хэмжилт ·{" "}
                {data.knowledge.filter((r) => !r.deletedAt).length} мэдлэгийн
                бичлэг · зорилго, төлөвлөгөө, тохиргоо
              </dd>
            </div>
            <div>
              <dt>
                {language === "en" ? "Primary storage" : "Үндсэн хадгалалт"}
              </dt>
              <dd>
                {store.repository.fallback
                  ? language === "en"
                    ? "Browser fallback storage"
                    : "Энэ браузерын жижиг хадгалалт"
                  : language === "en"
                    ? "This device’s IndexedDB database"
                    : "Энэ төхөөрөмжийн IndexedDB өгөгдлийн сан"}
              </dd>
            </div>
            <div>
              <dt>{language === "en" ? "Cloud sync" : "Үүлэн синк"}</dt>
              <dd>
                {account.syncEnabled
                  ? language === "en"
                    ? "On · private account"
                    : "Асаалттай · хувийн бүртгэл"
                  : language === "en"
                    ? "Off"
                    : "Унтраалттай"}
              </dd>
            </div>
            <div>
              <dt>
                {language === "en"
                  ? "Online Bondook consent"
                  : "Онлайн Бондоокийн зөвшөөрөл"}
              </dt>
              <dd>
                {ai
                  ? language === "en"
                    ? "On"
                    : "Асаасан"
                  : language === "en"
                    ? "Not enabled"
                    : "Өгөгдөөгүй"}
              </dd>
            </div>
            <div>
              <dt>{language === "en" ? "Last sync" : "Сүүлд синк хийсэн"}</dt>
              <dd>
                {synced
                  ? new Date(synced).toLocaleString("mn-MN")
                  : language === "en"
                    ? "None yet"
                    : "Хийгээгүй"}
              </dd>
            </div>
            <div>
              <dt>{language === "en" ? "Latest backup" : "Сүүлийн нөөц"}</dt>
              <dd>
                {backup
                  ? new Date(backup).toLocaleString("mn-MN")
                  : language === "en"
                    ? "None yet"
                    : "Одоогоор үүсээгүй"}
              </dd>
            </div>
          </dl>
          <div className="button-row privacy-actions">
            <button
              className="button primary"
              disabled={busy || working}
              onClick={() =>
                void run(
                  async () => {
                    const snapshot = store.exportData();
                    const b = await store.repository.backup(
                      namespace,
                      language === "en"
                        ? "User-created full backup"
                        : "Өөрийн үүсгэсэн бүрэн нөөц",
                      JSON.stringify(snapshot),
                    );
                    downloadJson(
                      snapshot,
                      `togtmol-v5-${new Date().toISOString().slice(0, 10)}.json`,
                    );
                    setBackup(b.createdAt);
                    await store.repository.setMetadata(
                      `last-export:${namespace}`,
                      b.createdAt,
                    );
                  },
                  language === "en"
                    ? "Full backup created."
                    : "Бүрэн нөөц үүсгэлээ.",
                )
              }
            >
              <Icon name="download" size={17} />
              {language === "en" ? "Download full backup" : "Бүрэн нөөц татах"}
            </button>
          </div>
          <p className="tiny muted">
            {language === "en"
              ? "The backup saves your current data as JSON. Use it to move data to another device."
              : "Нөөц файл нь энэ төхөөрөмж дээрх одоогийн өгөгдлийг бүхэлд нь JSON хэлбэрээр хадгална. Бусад төхөөрөмж рүү шилжихдээ энэ файлыг ашиглаж болно."}
          </p>
          {!account.user && (
            <button
              className="text-button"
              onClick={() => navigate("settings")}
            >
              {language === "en"
                ? "Account & connection settings →"
                : "Бүртгэл, холболтын тохиргоо →"}
            </button>
          )}
        </section>
      </section>
      <section className="card privacy-action-card">
        <div className="privacy-section-head">
          <div>
            <span className="eyebrow">CONTROL CENTER</span>
            <h2>
              {language === "en" ? "Consent & backups" : "Зөвшөөрөл ба нөөц"}
            </h2>
            <p>
              {language === "en"
                ? "Manage online services and local data separately."
                : "Онлайн үйлчилгээ болон локал өгөгдлөө тусад нь удирдана."}
            </p>
          </div>
        </div>
        <div className="privacy-action-grid">
          <article>
            <span className="privacy-action-icon">◈</span>
            <div>
              <strong>
                {language === "en" ? "AI processing" : "AI боловсруулалт"}
              </strong>
              <p>
                {ai
                  ? "Онлайн Бондоок ашиглах зөвшөөрөл асаалттай."
                  : "Онлайн Бондоокт зөвшөөрөл өгөөгүй."}
              </p>
            </div>
            <button
              className="button small"
              disabled={!ai || busy}
              onClick={() =>
                void run(
                  () =>
                    store.mutate((d) => ({
                      ...d,
                      settings: {
                        ...d.settings,
                        updatedAt: Date.now(),
                        extras: {
                          ...d.settings.extras,
                          aiEnabled: false,
                          aiIncludeNotes: false,
                        },
                      },
                    })),
                  "Онлайн Бондоокийн зөвшөөрлийг унтраалаа.",
                )
              }
            >
              {language === "en"
                ? "Disable AI processing"
                : "AI боловсруулалтыг унтраах"}
            </button>
          </article>
          <article>
            <span className="privacy-action-icon">☁</span>
            <div>
              <strong>{language === "en" ? "Cloud sync" : "Үүлэн синк"}</strong>
              <p>
                {account.syncEnabled
                  ? "Энэ бүртгэлтэй автоматаар синк хийнэ."
                  : "Энэ төхөөрөмж локал өгөгдөл ашиглаж байна."}
              </p>
            </div>
            {account.syncEnabled ? (
              <button
                className="button small"
                disabled={busy || working}
                onClick={() =>
                  void run(
                    account.disableSync,
                    language === "en"
                      ? "Cloud sync disabled."
                      : "Үүлэн синк унтраалаа.",
                  )
                }
              >
                Унтраах
              </button>
            ) : (
              <button
                className="button small"
                disabled={!account.user || busy || working}
                onClick={() => void run(() => account.connect(false))}
              >
                Асаах
              </button>
            )}
          </article>
          <article>
            <span className="privacy-action-icon">↥</span>
            <div>
              <strong>
                {language === "en"
                  ? "Automatic backup reminders"
                  : "Автомат нөөцийн сануулга"}
              </strong>
              <p>
                {data.settings.extras.backupReminder === true
                  ? "14 хоног тутам нөөц сануулна."
                  : "Нөөцийн сануулга унтраалттай."}
              </p>
            </div>
            <label className="switch-control">
              <input
                type="checkbox"
                checked={data.settings.extras.backupReminder === true}
                onChange={(e) => {
                  const enabled = e.target.checked;
                  void run(() =>
                    store.mutate((d) => ({
                      ...d,
                      settings: {
                        ...d.settings,
                        updatedAt: Date.now(),
                        extras: {
                          ...d.settings.extras,
                          backupReminder: enabled,
                        },
                      },
                    })),
                  );
                }}
              />
              <span aria-hidden="true" />
            </label>
          </article>
        </div>
      </section>
      <DataSettings />
      {namespace.startsWith("account:") && (
        <section className="card danger-zone">
          <div className="privacy-section-head">
            <div>
              <span className="eyebrow">THIS DEVICE</span>
              <h2>Энэ төхөөрөмжийн локал өгөгдөл</h2>
              <p>
                Энэ төхөөрөмж дээр хадгалагдсан хуулбарыг цэвэрлэнэ. Үүлэн түүх
                болон бусад бүртгэл устахгүй.
              </p>
            </div>
            <span className="privacy-chip danger">
              {language === "en" ? "NOTICE" : "АНХААР"}
            </span>
          </div>
          <button
            className="button danger-text"
            disabled={working || busy}
            onClick={() => setLocalReset(true)}
          >
            Локал хуулбарыг цэвэрлэх
          </button>
        </section>
      )}
      {localReset && (
        <Modal
          title="Локал хуулбарыг цэвэрлэх"
          onClose={() => {
            if (!working) setLocalReset(false);
          }}
        >
          <div className="form-stack">
            <label>
              Баталгаажуулахын тулд ЦЭВЭРЛЭХ гэж бичнэ үү
              <input
                value={localConfirmation}
                onChange={(e) => setLocalConfirmation(e.target.value)}
              />
            </label>
            <button
              className="button"
              disabled={working || localConfirmation !== "ЦЭВЭРЛЭХ"}
              onClick={async () => {
                setWorking(true);
                if (
                  await run(async () => {
                    await account.disableSync();
                    await store.clearLocalData();
                    clearGeminiConfig();
                  }, "Локал хуулбарыг цэвэрлэж, нөөцийг үлдээлээ.")
                )
                  setLocalReset(false);
                setWorking(false);
              }}
            >
              Нөөцөлж цэвэрлэх
            </button>
          </div>
        </Modal>
      )}
      <section className="card danger-zone">
        <div className="privacy-section-head">
          <div>
            <span className="eyebrow">REMOTE DATA</span>
            <h2>Үүлэн суралцах түүхийг цэвэрлэх</h2>
            <p>
              Зөвхөн энэ бүртгэлийн үүлэнд хадгалсан суралцах түүхэд үйлчилнэ.
            </p>
          </div>
          <span className="privacy-chip danger">
            {language === "en" ? "DELETION" : "УСТГАЛТ"}
          </span>
        </div>
        <p>
          Хичээл, хэмжилт, тэмдэглэл, зураг, карт, сорил, зорилго болон үүлэн
          тохиргоо устна. Бүртгэл өөрөө устахгүй. Нөөц үүсгэх боломжгүй бол
          устгал эхлэхгүй.
        </p>
        <button
          className="button danger-text"
          disabled={
            !account.user ||
            namespace !== `account:${account.user?.id}` ||
            working
          }
          onClick={() => setDeleting(true)}
        >
          Үүлэн түүхийг цэвэрлэх
        </button>
      </section>
      {deleting && (
        <Modal
          title="Үүлэн түүхийг цэвэрлэх"
          onClose={() => {
            if (!working) setDeleting(false);
          }}
        >
          <form
            className="form-stack"
            onSubmit={(e) => {
              e.preventDefault();
              if (confirmation !== "ҮҮЛНЭЭС УСТГАХ") return;
              setWorking(true);
              void run(
                account.deleteCloud,
                "Үүлэн түүхийг нөөцлөөд цэвэрлэлээ.",
              ).then((ok) => {
                setWorking(false);
                if (ok) {
                  setDeleting(false);
                  setConfirmation("");
                }
              });
            }}
          >
            <p>
              Хичээл, хэмжилт, тэмдэглэл, зураг, карт, сорил, зорилго болон
              үүлэнд хадгалсан тохиргоо устна. Нөөц үүсгэж чадахгүй бол
              устгахгүй.
            </p>
            <label>
              ҮҮЛНЭЭС УСТГАХ гэж бичнэ үү
              <input
                value={confirmation}
                onChange={(e) => setConfirmation(e.target.value)}
              />
            </label>
            <button
              className="button"
              disabled={working || confirmation !== "ҮҮЛНЭЭС УСТГАХ"}
            >
              {working ? "Нөөцөлж, цэвэрлэж байна…" : "Нөөцлөөд үүлнээс устгах"}
            </button>
          </form>
        </Modal>
      )}
    </div>
  );
}
