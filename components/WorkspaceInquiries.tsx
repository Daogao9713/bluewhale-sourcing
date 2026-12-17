import { useEffect, useRef, useState } from "react";
import s from "./WorkspaceInquiries.module.css";

type Props = { lang: "zh" | "en"; onExpired: () => void; refresh: number };
type Summary = {
  id: string;
  created_at: string;
  company_name: string | null;
  product_name: string | null;
  model_number: string | null;
  preferred_language: string | null;
};
type Detail = Summary & {
  contact_name: string | null;
  email: string | null;
  phone: string | null;
  country: string | null;
  quantity: string | number | null;
  message: string | null;
};
type Page = { items: Summary[]; hasNext: boolean };

const fields = ["company_name", "contact_name", "email", "product_name", "model_number"] as const;
const detailFields = [...fields, "phone", "country", "preferred_language", "quantity", "message"] as const;
const languages = ["zh", "ja", "en"] as const;
const initial = { field: "company_name", keyword: "", language: "" };

const copy = {
  zh: {
    title: "客户询盘", field: "检索字段", keyword: "关键词", preferred_language: "沟通语言",
    company_name: "公司", contact_name: "联系人", email: "邮箱", product_name: "产品", model_number: "型号",
    phone: "电话", country: "地区", quantity: "规模或数量", message: "项目需求",
    all: "全部语言", zh: "中文", ja: "日语", en: "英语", search: "查询", clear: "清空",
    prev: "上一页", next: "下一页", page: (n: number) => `第 ${n} 页`,
    open: "查看详情", close: "收起详情", empty: "暂无客户询盘。", none: "没有匹配的询盘，请调整条件后查询。",
    missing: "未填写", loading: "正在读取…", retry: "重试", failed: "读取失败，请稍后重试。",
    gone: "该询盘已不存在，请重新查询。", invalid: "关键词不能包含星号或控制字符。",
    end: "已到检索上限，请缩小查询范围。", newest: "最新在前 · 北京时间",
  },
  en: {
    title: "Inquiries", field: "Search field", keyword: "Keyword", preferred_language: "Language",
    company_name: "Company", contact_name: "Contact", email: "Email", product_name: "Product", model_number: "Model",
    phone: "Phone", country: "Region", quantity: "Scope or quantity", message: "Project requirements",
    all: "All languages", zh: "Chinese", ja: "Japanese", en: "English", search: "Search", clear: "Clear",
    prev: "Previous", next: "Next", page: (n: number) => `Page ${n}`,
    open: "View details", close: "Hide details", empty: "No inquiries yet.", none: "No matches. Try another search.",
    missing: "Not provided", loading: "Loading…", retry: "Retry", failed: "Unable to load. Please try again.",
    gone: "Inquiry no longer available. Run the search again.", invalid: "Remove asterisks or control characters.",
    end: "Search limit reached. Narrow your search.", newest: "Newest first · UTC+8",
  },
};
type Labels = (typeof copy)[Props["lang"]];
const date = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Asia/Shanghai", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit",
});

function language(code: string | null, t: Labels) {
  const known = languages.find(value => value === code);
  return known ? t[known] : code || t.missing;
}

// Only keep the current query in memory. Neither the keyword nor the inquiry ID belongs in a URL.
function useInquiry<T>(body: string, onExpired: Props["onExpired"], detailId?: string) {
  const [result, setResult] = useState<{ data?: T; error?: number }>({});
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    const signal = controller.signal;
    async function load() {
      try {
        const response = await fetch("/api/workspace/inquiries", {
          method: "POST", headers: { "Content-Type": "application/json" },
          credentials: "same-origin", cache: "no-store", body, signal,
        });
        if (signal.aborted) return;
        if (response.status === 401) return onExpired();
        if (!response.ok) return setResult({ error: response.status });
        const data = await response.json();
        if (signal.aborted) return;
        const valid = detailId !== undefined
          ? data?.item?.id === detailId
          : Array.isArray(data?.items) && typeof data.hasNext === "boolean" &&
            data.items.every((item: Summary) => typeof item?.id === "string");
        setResult(valid ? { data } : { error: 500 });
      } catch {
        if (!signal.aborted) setResult({ error: 500 });
      }
    }
    void load();
    return () => controller.abort();
  }, [attempt, body, detailId, onExpired]);
  return { ...result, retry() { setResult({}); setAttempt(n => n + 1); } };
}

function Feedback({ error, retry, t }: { error?: number; retry: () => void; t: Labels }) {
  if (!error) return <p role="status">{t.loading}</p>;
  return (
    <div role="alert" className={s.warning}>
      {error === 404 ? t.gone : t.failed}
      {error !== 404 && <button onClick={retry}>{t.retry}</button>}
    </div>
  );
}

function InquiryDetail({ id, t, onExpired }: { id: string; t: Labels; onExpired: Props["onExpired"] }) {
  const { data, error, retry } = useInquiry<{ item: Detail }>(JSON.stringify({ action: "detail", id }), onExpired, id);
  if (!data) return <Feedback error={error} retry={retry} t={t} />;
  return (
    <dl className={s.detail}>
      {detailFields.map(field => (
        <div key={field}>
          <dt>{t[field]}</dt>
          <dd dir="auto">{field === "preferred_language"
            ? language(data.item[field], t)
            : data.item[field] === "" ? t.missing : data.item[field] ?? t.missing}</dd>
        </div>
      ))}
    </dl>
  );
}

type Query = typeof initial & { page: number };
function Results({ query, t, onExpired, go }: {
  query: Query; t: Labels; onExpired: Props["onExpired"]; go: (page: number) => void;
}) {
  const [selected, setSelected] = useState<string | null>(null);
  const { data, error, retry } = useInquiry<Page>(JSON.stringify({ action: "list", ...query }), onExpired);
  const { page } = query;
  if (!data) return <Feedback error={error} retry={retry} t={t} />;
  return (
    <>
      <div className={s.bar}>
        <p role="status">{t.page(page)} · {t.newest}</p>
        <div className={s.actions}>
          <button disabled={page === 1} onClick={() => go(page - 1)}>{t.prev}</button>
          <button disabled={!data.hasNext || page >= 10000} onClick={() => go(page + 1)}>{t.next}</button>
        </div>
      </div>
      {page >= 10000 && <p>{t.end}</p>}
      {!data.items.length && <p role="status">{query.keyword || query.language || page > 1 ? t.none : t.empty}</p>}
      {data.items.map(row => {
        const open = selected === row.id;
        const time = Date.parse(row.created_at);
        return (
          <article key={row.id} className={s.row}>
            <div className={s.summary}>
              <div>
                <h3 dir="auto">{row.company_name || t.missing}</h3>
                <span>{Number.isFinite(time) ? date.format(time) : t.missing}</span>
              </div>
              <div dir="auto">{[row.product_name, row.model_number].filter(Boolean).join(" / ") || t.missing}</div>
              <span>{language(row.preferred_language, t)}</span>
              <button aria-expanded={open} onClick={() => setSelected(open ? null : row.id)}>
                {open ? t.close : t.open}
              </button>
            </div>
            {open && <InquiryDetail id={row.id} t={t} onExpired={onExpired} />}
          </article>
        );
      })}
    </>
  );
}

export default function WorkspaceInquiries({ lang, onExpired, refresh }: Props) {
  const t = copy[lang];
  const [draft, setDraft] = useState(initial);
  const [query, setQuery] = useState<Query>({ ...initial, page: 1 });
  const [revision, setRevision] = useState(0);
  const heading = useRef<HTMLHeadingElement>(null);

  function run(next: Query) {
    setQuery(next);
    setRevision(n => n + 1);
    heading.current?.focus();
  }

  return (
    <section lang={lang} className={s.panel}>
      <h2 ref={heading} tabIndex={-1}>{t.title}</h2>
      <form role="search" autoComplete="off" onSubmit={event => {
        event.preventDefault();
        run({ ...draft, keyword: draft.keyword.trim(), page: 1 });
      }}>
        <label>{t.field}
          <select value={draft.field} onChange={e => setDraft({ ...draft, field: e.target.value })}>
            {fields.map(field => <option key={field} value={field}>{t[field]}</option>)}
          </select>
        </label>
        <label>{t.keyword}
          <input type="search" maxLength={100} spellCheck={false} value={draft.keyword}
            pattern={String.raw`[^*\p{Cc}]*`} title={t.invalid}
            onChange={e => setDraft({ ...draft, keyword: e.target.value })} />
        </label>
        <label>{t.preferred_language}
          <select value={draft.language} onChange={e => setDraft({ ...draft, language: e.target.value })}>
            <option value="">{t.all}</option>
            {languages.map(code => <option value={code} key={code}>{t[code]}</option>)}
          </select>
        </label>
        <div className={s.actions}>
          <button type="submit">{t.search}</button>
          <button type="button" onClick={() => { setDraft(initial); run({ ...initial, page: 1 }); }}>{t.clear}</button>
        </div>
      </form>
      <Results key={`${revision}-${refresh}`} query={query} t={t} onExpired={onExpired}
        go={page => { setDraft({ field: query.field, keyword: query.keyword, language: query.language }); run({ ...query, page }); }} />
    </section>
  );
}
