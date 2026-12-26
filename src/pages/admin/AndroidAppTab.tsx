import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { toast } from "react-toastify";
import { Check, FileCheck2, Upload, X } from "lucide-react";
import appIcon from "../../assets/app/app-icon.svg";
import { Btn, Card, ErrorNote, Loading, Pill, inputClass } from "../../components/Admin/kit";
import { errorMessage } from "../../services/roles";
import { cancelApp, getAdminApp, mb, putAppLive, setAppOffer, uploadApp, type AdminApp, type AppCheck } from "../../services/appRelease";
import Switch from "./automate/Switch";

/*
  Admin, Website, Android app (approved 26 Dec 2026): put a new app file on the website.
  The server checks the file first. Students get it only after "Put version ... live".
  Super admins only, here and on the server.
*/
const when = (iso: string | null) =>
  iso ? new Date(iso).toLocaleString("en-NG", { day: "numeric", month: "long", year: "numeric", hour: "numeric", minute: "2-digit", timeZone: "Africa/Lagos" }) : "";
const day = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Africa/Lagos" }) : "");

const Fact = ({ label, children }: { label: string; children: ReactNode }) => (
  <div>
    <p className="text-[12px] font-semibold text-[#475467]">{label}</p>
    <p className="text-[16px] font-semibold text-[#101828]">{children}</p>
  </div>
);

const Result = ({ ok, title, text }: { ok: boolean; title: string; text: string }) => (
  <li className="flex gap-3">
    <span className={`flex h-[26px] w-[26px] shrink-0 items-center justify-center rounded-full ${ok ? "bg-[#ECFDF3] text-[#067647]" : "bg-[#FEF3F2] text-[#B42318]"}`}>
      {ok ? <Check size={15} strokeWidth={3} aria-label="Yes" /> : <X size={14} strokeWidth={3} aria-label="No" />}
    </span>
    <span className="min-w-0">
      <span className={`block text-[14px] font-semibold ${ok ? "text-[#101828]" : "text-[#B42318]"}`}>{title}</span>
      <span className="block break-words text-[13px] text-[#475467]">{text}</span>
    </span>
  </li>
);

function Checks({ c }: { c: AppCheck }) {
  const key = c.keyProblem === "test" ? "This is a test build. Phones would refuse it as an update" : c.keyProblem === "broken" ? "The signature is missing or the file is damaged" : "Phones would refuse it as an update";
  return (
    <ul className="grid gap-4 border-t border-[#EAECF0] pt-4 md:grid-cols-3">
      <Result ok={c.checks.app} title={c.checks.app ? "It is the AlignTraits app" : "It is not the AlignTraits app"} text={c.packageName} />
      <Result
        ok={c.checks.newer}
        title={c.checks.newer ? "It is newer" : "It is not newer"}
        text={!c.liveBuild ? "The first version on the website" : c.checks.newer ? `${c.build} comes after ${c.liveBuild}, the last one that was live` : `This is ${c.build}. ${c.liveBuild} has already been live`}
      />
      <Result ok={c.checks.key} title={c.checks.key ? "It has your permanent key" : "It does not have your permanent key"} text={c.checks.key ? "Installs on top of the old version" : key} />
    </ul>
  );
}

const reason = (c: AppCheck) =>
  !c.checks.app
    ? "Choose the AlignTraits file: app-release.apk from the GitHub run."
    : !c.checks.newer
      ? "Run the build again on GitHub. Every run gets a higher number."
      : c.keyProblem === "broken"
        ? "Download the file from GitHub again and try once more."
        : "Check that APP_KEY and APP_KEY_PASSWORD are in GitHub, run the build again, and use the new file.";

export default function AndroidAppTab() {
  const [data, setData] = useState<AdminApp | null>(null);
  const [error, setError] = useState("");
  const [check, setCheck] = useState<AppCheck | null>(null);
  const [name, setName] = useState("");
  const [sending, setSending] = useState<number | null>(null);
  const [over, setOver] = useState(false);
  const [notes, setNotes] = useState("");
  const [must, setMust] = useState(false);
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  const load = useCallback(
    () =>
      getAdminApp()
        .then((d) => {
          setData(d);
          setError("");
        })
        .catch((err) => setError(errorMessage(err, "We could not load this page."))),
    [],
  );
  useEffect(() => {
    load();
  }, [load]);

  const send = async (file?: File | null) => {
    if (!file || sending !== null) return;
    if (!/\.apk$/i.test(file.name)) {
      toast.error(/\.zip$/i.test(file.name) ? "Unzip it first, then choose app-release.apk." : "Choose a file that ends in .apk.");
      return;
    }
    setCheck(null);
    setName(file.name);
    setSending(0);
    try {
      setCheck(await uploadApp(file, setSending));
      await load();
    } catch (err) {
      toast.error(errorMessage(err, "The upload did not finish. Try again."));
    } finally {
      setSending(null);
      if (input.current) input.current.value = "";
    }
  };

  const act = async (fn: () => Promise<string | void>) => {
    setBusy(true);
    try {
      const m = await fn();
      if (m) toast.success(m);
      await load();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  if (error) return <ErrorNote>{error}</ErrorNote>;
  if (!data) return <Loading />;

  const { live, waiting } = data;
  const refused = check && !check.accepted ? check : null;
  const pick = () => input.current?.click();
  const picker = <input ref={input} type="file" accept=".apk,application/vnd.android.package-archive" className="hidden" onChange={(e) => send(e.target.files?.[0])} />;

  // A file that passed the checks and waits for a yes.
  if (waiting && !refused && sending === null) {
    return (
      <>
        {picker}
        <Card>
          <div className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#F2F5F9] text-[#004085]">
                <FileCheck2 size={22} aria-hidden="true" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[15px] font-semibold text-[#101828]">{name || "app-release.apk"}</p>
                <p className="text-[13px] text-[#475467]">
                  Version {waiting.versionName} ({waiting.build}) · {mb(waiting.size)}
                </p>
              </div>
              <Btn tone="secondary" onClick={pick}>
                Choose another file
              </Btn>
            </div>
            {check ? (
              <Checks c={check} />
            ) : (
              <p className="border-t border-[#EAECF0] pt-4 text-[14px] text-[#475467]">Checked on {when(waiting.createdAt)}. It passed, and it waits for you.</p>
            )}
          </div>
        </Card>
        <Card>
          <div className="flex flex-col gap-4">
            <label className="flex flex-col gap-1.5 text-[14px] font-medium text-[#344054]">
              What is new, in one or two sentences
              <textarea value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={300} rows={3} className={`${inputClass} !h-auto py-2.5`} />
              <span className="text-[12px] font-normal text-[#667085]">Students read this in the app when it tells them about the new version.</span>
            </label>
            <div className="flex items-center gap-4 border-t border-[#EAECF0] pt-4">
              <div className="flex-1">
                <p className="text-[14px] font-semibold text-[#101828]">Students must update</p>
                <p className="text-[13px] text-[#475467]">Only for a serious problem, such as wrong cut-offs. The old version stops until they update.</p>
              </div>
              <Switch on={must} onChange={setMust} label="Students must update" />
            </div>
            <div className="flex flex-wrap justify-end gap-2.5">
              <Btn
                tone="secondary"
                disabled={busy}
                onClick={() =>
                  act(async () => {
                    await cancelApp(waiting.id);
                    setCheck(null);
                  })
                }
              >
                Cancel
              </Btn>
              <Btn
                busy={busy}
                disabled={notes.trim().length < 5}
                onClick={() =>
                  act(async () => {
                    const m = await putAppLive(waiting.id, { notes: notes.trim(), mustUpdate: must });
                    setCheck(null);
                    setNotes("");
                    setMust(false);
                    return m;
                  })
                }
              >
                Put version {waiting.versionName} live
              </Btn>
            </div>
          </div>
        </Card>
      </>
    );
  }

  if (refused) {
    return (
      <>
        {picker}
        <Card>
          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#F2F5F9] text-[#004085]">
                <FileCheck2 size={22} aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-[15px] font-semibold text-[#101828]">{name}</p>
                <p className="text-[13px] text-[#475467]">
                  Version {refused.versionName} ({refused.build}) · {mb(refused.size)}
                </p>
              </div>
            </div>
            <Checks c={refused} />
            <p role="alert" className="rounded-xl bg-[#FEF3F2] px-4 py-3.5 text-[14px] leading-[22px] text-[#7A271A]">
              This file was not put up. {live ? `Students still get version ${live.versionName} (${live.build}). ` : ""}
              {reason(refused)}
            </p>
            <div className="flex flex-wrap justify-end gap-2.5">
              <Btn tone="secondary" onClick={() => setCheck(null)}>
                Back
              </Btn>
              <Btn onClick={pick}>Choose another file</Btn>
            </div>
          </div>
        </Card>
      </>
    );
  }

  return (
    <>
      {picker}
      {live && (
        <Card>
          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-3.5">
              <img src={appIcon} alt="" className="h-[52px] w-[52px]" />
              <div className="min-w-0">
                <p className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[17px] font-semibold text-[#101828]">
                  Version {live.versionName} ({live.build}) {data.offer && data.bucket ? <Pill tone="green">On the website</Pill> : <Pill>Not offered</Pill>}
                </p>
                <p className="text-[13px] text-[#475467]">
                  Put up by {live.by || "an admin"}, {when(live.liveAt)}
                </p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3.5 md:grid-cols-4">
              <Fact label="File size">{mb(live.size)}</Fact>
              <Fact label="Downloads">{live.downloads.toLocaleString("en-NG")}</Fact>
              <Fact label="Students on it">{live.students.toLocaleString("en-NG")}</Fact>
              <Fact label="On an older one">{live.studentsOlder.toLocaleString("en-NG")}</Fact>
            </div>
            <div className="flex items-center gap-4 border-t border-[#EAECF0] pt-4">
              <div className="flex-1">
                <p className="text-[14px] font-semibold text-[#101828]">Offer the app on the website</p>
                <p className="text-[13px] text-[#475467]">The message after sign up, the dashboard card and aligntraits.com/app.</p>
              </div>
              <Switch on={data.offer} busy={busy} onChange={(on) => act(() => setAppOffer(on))} label="Offer the app on the website" />
            </div>
          </div>
        </Card>
      )}
      <Card>
        <h2 className="text-[16px] font-semibold text-[#101828]">Put up a new version</h2>
        <p className="mb-4 mt-1 text-[13px] text-[#475467]">Use the file from the green GitHub run: unzip aligntraits-android and take app-release.apk.</p>
        {!data.bucket ? (
          <p className="rounded-xl bg-[#FFFAEB] px-4 py-3.5 text-[14px] leading-[22px] text-[#7A4A00]">
            The bucket that keeps app files is not connected on Railway yet. Add it there first, then refresh this page. The steps are in the update's README.
          </p>
        ) : (
          <button
            type="button"
            onClick={pick}
            disabled={sending !== null}
            onDragOver={(e) => {
              e.preventDefault();
              setOver(true);
            }}
            onDragLeave={() => setOver(false)}
            onDrop={(e) => {
              e.preventDefault();
              setOver(false);
              send(e.dataTransfer.files?.[0]);
            }}
            className={`flex w-full flex-col items-center gap-2 rounded-[14px] border-2 border-dashed px-5 py-6 text-center transition-colors sm:py-10 ${over ? "border-[#004085] bg-[#E6F2FF]" : "border-[#99B3CE] bg-[#F7FAFD] hover:bg-[#EEF4FF]"}`}
          >
            {sending !== null ? (
              <span className="flex w-full max-w-[360px] flex-col items-center gap-2" role="status">
                <span className="text-[16px] font-semibold text-[#101828]">{sending < 1 ? `Sending ${name}, ${Math.round(sending * 100)}%` : "Checking the file"}</span>
                <span className="h-2 w-full overflow-hidden rounded-full bg-[#DBE4EE]">
                  <span className="block h-full rounded-full bg-[#004085] transition-[width]" style={{ width: `${Math.round(sending * 100)}%` }} />
                </span>
                <span className="text-[13px] text-[#475467]">Keep this page open.</span>
              </span>
            ) : (
              <>
                <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-white text-[#004085]">
                  <Upload size={24} aria-hidden="true" />
                </span>
                <span className="text-[16px] font-semibold text-[#101828]">
                  <span className="hidden sm:inline">Drop the .apk file here</span>
                  <span className="sm:hidden">Tap to choose the .apk file</span>
                </span>
                <span className="hidden text-[14px] font-semibold text-[#004085] sm:inline">or choose it from your computer</span>
                <span className="text-[13px] text-[#475467]">Nothing changes for students until you have checked it and put it live.</span>
              </>
            )}
          </button>
        )}
      </Card>
      {data.older.length > 0 && (
        <Card>
          <h2 className="mb-3 text-[16px] font-semibold text-[#101828]">Earlier versions</h2>
          <ul>
            {data.older.map((v) => (
              <li key={v.id} className="flex flex-wrap items-center gap-x-4 gap-y-0.5 border-t border-[#EAECF0] py-3 text-[14px] text-[#475467]">
                <span className="w-[130px] font-semibold text-[#101828]">
                  {v.versionName} ({v.build})
                </span>
                <span className="flex-1">
                  {day(v.liveAt)}, put up by {v.by || "an admin"}
                </span>
                <span>{v.downloads.toLocaleString("en-NG")} downloads</span>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </>
  );
}
