"use client";
import {
  StatisticCard,
  Empty,
  Profiles,
  LetterCards,
} from "@/components/cards";
import Image from "next/image";
import { logout } from "@/app/actions";
import { RoundForm, type Round } from "./rounds";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useState } from "react";
import {
  House,
  CalendarHeart,
  Users,
  HeartHandshake,
  Mail,
  BookHeart,
  Settings,
  Menu,
  ChevronDown,
  ChevronRight,
  ArrowRight,
  Heart,
  Upload,
  WandSparkles,
  Sparkles,
  Activity,
  UserRoundCheck,
  HeartPulse,
  Send,
  Flower2,
  LogOut,
} from "lucide-react";
import logo from "@/app/assets/logo.svg";
import { Letter, Pet } from "@/components/art";
import { Sheet } from "@/components/ui/dialog";
import { activity, pairs, sections } from "@/features/home/data";

const nav = [
  ["Love Rounds", CalendarHeart],
  ["Lovely Souls", Users],
  ["Match Studio", HeartHandshake],
  ["Love Letters", Mail],
  ["Memory Lane", BookHeart],
  ["Settings", Settings],
] as const;
const stats = [
  ["Total respondents", 128, Users],
  ["Eligible souls", 112, UserRoundCheck],
  ["Potential matches", 48, HeartHandshake],
  ["Approved matches", 32, Heart],
] as const;
const messages = [
  ["Pending consent", 16, HeartPulse],
  ["Ready to introduce", 8, Mail],
  ["Messages sent", 40, Send],
] as const;
type View =
  keyof typeof sections | "Suggested matches" | "Menu" | "Help" | number;
export default function Studio({
  name,
  rounds,
}: {
  name: string;
  rounds: Round[];
}) {
  const [selected, select] = useState("");
  const active =
    rounds.find((r) => r.id === selected) ??
    (selected === "sample" ? undefined : rounds[0]);
  const router = useRouter();
  const c = active?.counts;
  const empty = selected !== "sample";
  const [view, setView] = useState<View | null>(null);
  function open(next: View) {
    if (
      empty &&
      [
        "Import respondents",
        "Generate matches",
        "Lovely Souls",
        "Match Studio",
        "Love Letters",
        "Settings",
      ].includes(String(next))
    ) {
      if (!active || active.status === "archived") {
        setView("Love Rounds");
        return;
      }
      const tab =
        next === "Import respondents"
          ? "Import"
          : next === "Generate matches"
            ? "Match Studio"
            : String(next);
      router.push("/rounds/" + active.id + "?tab=" + encodeURIComponent(tab));
      return;
    }
    if (view === null)
      document.activeElement?.setAttribute("data-return-focus", "");
    setView(next);
  }
  const sidebar = (
    <>
      <Image
        className="brand"
        src={logo}
        width={210}
        height={50}
        alt="curatedheart"
        priority
      />
      <nav aria-label="Main">
        <button
          className="selected"
          aria-current="page"
          onClick={() => {
            setView(null);
            window.scrollTo(0, 0);
          }}
        >
          <House />
          Home
          <Heart className="tiny" fill="currentColor" />
        </button>
        {nav.map(([label, Icon]) => (
          <button key={label} onClick={() => open(label)}>
            <Icon />
            {label}
          </button>
        ))}
      </nav>
      <div className="foot">
        <div className="sticker">
          <Pet />
          <Heart fill="#ffaac9" />
          <span>made with love</span>
        </div>
        <button className="textlink" onClick={() => open("Help")}>
          Studio help
        </button>
        <Link href="/password">Change password</Link>
        <form action={logout}>
          <button className="textlink">
            <LogOut size={18} />
            Sign out
          </button>
        </form>
      </div>
    </>
  );
  function suggestions(count: number) {
    return pairs.slice(0, count).map(({ names, score }, i) => (
      <button className="pair" key={names} onClick={() => open(i)}>
        <span className="portraits">
          <Pet kind={(i * 2) % 6} />
          <Heart fill="#f578a6" />
          <Pet kind={(i * 2 + 1) % 6} />
        </span>
        <strong>{names}</strong>
        <span className="score">
          <Heart size={14} fill="currentColor" />
          {score}%
        </span>
        <ChevronRight size={18} />
      </button>
    ));
  }
  return (
    <div className="studio">
      <aside>{sidebar}</aside>
      <main className="home">
        <header>
          <button
            className="menu"
            aria-label="Open menu"
            onClick={() => open("Menu")}
          >
            <Menu />
          </button>
          <h1>Home</h1>
          <span className="sample">
            {empty ? "Shared studio" : "Fictional data"}
          </span>
          <label className="selector">
            <CalendarHeart />
            <select
              aria-label="Matchmaking round"
              value={active?.id ?? (empty ? "" : "sample")}
              onChange={(e) => select(e.target.value)}
            >
              {!rounds.length && <option value="">No rounds yet</option>}
              {rounds.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name} · {r.status}
                </option>
              ))}
              <option value="sample">Spring Bloom · Sample</option>
            </select>
            <ChevronDown />
          </label>
        </header>
        {empty && !active && (
          <section className="panel block">
            <h2>Let’s get started</h2>
            <p>
              Create your first round in Love Rounds, or choose Spring Bloom
              above to explore a fictional example.
            </p>
            <button className="textlink" onClick={() => open("Help")}>
              Show me around
            </button>
          </section>
        )}
        <section className="hero panel">
          <div>
            <h2>
              Hello, {name}! <Heart fill="#fa89ab" />
            </h2>
            <p className="script">
              {empty
                ? "A new love story starts here."
                : "Let’s make some sweet connections today."}
            </p>
            <div className="actions">
              <button
                className="btn pink"
                onClick={() => open("Import respondents")}
              >
                <Upload />
                {empty
                  ? active
                    ? "Import respondents"
                    : "Create first round"
                  : "Import respondents"}
              </button>
              <button
                className="btn"
                disabled={empty && !active}
                onClick={() => open("Generate matches")}
              >
                <WandSparkles />
                Generate matches
              </button>
            </div>
          </div>
          <Letter />
        </section>
        <section aria-label="Round overview" className="stats">
          {stats.map(([name, total, Icon], i) => (
            <StatisticCard
              key={name}
              name={name}
              total={
                empty
                  ? ([c?.total, c?.eligible, c?.suggested, c?.approved][i] ?? 0)
                  : total
              }
              icon={Icon}
              tone={i}
            />
          ))}
        </section>
        <div className="columns">
          <section className="panel block">
            <div className="row">
              <h2>
                <Sparkles />
                Suggested matches
              </h2>
              {!empty && (
                <button
                  className="textlink"
                  onClick={() => open("Suggested matches")}
                >
                  View all <ArrowRight size={16} />
                </button>
              )}
            </div>
            {empty ? (
              <Empty>
                <button
                  className="textlink"
                  onClick={() => open("Match Studio")}
                >
                  Open Match Studio to review your round
                </button>
              </Empty>
            ) : (
              suggestions(3)
            )}
            <div className="unmatched">
              <Users size={17} />
              {empty ? (c?.eligible ?? 0) - (c?.paired ?? 0) : 16} unmatched
              eligible souls
            </div>
          </section>
          <section className="panel block">
            <h2>
              <Mail />
              Message progress
            </h2>
            <div className="progress">
              <strong>
                {empty ? 0 : 40} of {empty ? (c?.approved ?? 0) * 2 : 64} sent
              </strong>
              <b>{empty ? 0 : 63}%</b>
            </div>
            <div className="track">
              <div style={{ width: empty ? 0 : "62.5%" }} />
            </div>
            {messages.map(([name, value, Icon], i) => (
              <div className="message" key={name}>
                <span className={"tone" + i}>
                  <Icon size={17} />
                </span>
                {name}
                <b>{empty ? (i === 0 ? (c?.approved ?? 0) * 2 : 0) : value}</b>
              </div>
            ))}
            <button className="textlink" onClick={() => open("Love Letters")}>
              Open Love Letters <ArrowRight size={16} />
            </button>
          </section>
        </div>
        <section className="panel block activity">
          <h2>
            <Activity />
            Recent activity
          </h2>
          {empty ? (
            <p>See import history in the Import tab for this round.</p>
          ) : (
            activity.map((item, i) => (
              <p key={item}>
                <Flower2 size={17} />
                {item}
                <span>{["10 min ago", "1 hour ago", "Yesterday"][i]}</span>
              </p>
            ))
          )}
        </section>
      </main>
      {view !== null && (
        <Sheet
          key={view === "Menu" ? "drawer" : "dialog"}
          drawer={view === "Menu"}
          title={typeof view === "number" ? pairs[view].names : view}
          onClose={() => setView(null)}
        >
          {view === "Menu" ? (
            sidebar
          ) : view === "Help" ? (
            <>
              <p>
                1. In Love Rounds, create a round for each matchmaking event.
              </p>
              <p>
                2. Use the round menu on Home to switch between events. Meo and
                Aika see the same rounds.
              </p>
              <p>
                3. Choose Spring Bloom to try Lovely Souls, Match Studio and
                Love Letters. Those examples are fictional. Use Import
                respondents in a shared round to start.
              </p>
              <p>For account help, contact Meo privately.</p>
            </>
          ) : view === "Love Rounds" ? (
            <>
              <p>Changes are shared with your fellow matchmaker.</p>
              <RoundForm />
              {rounds.map((r) => (
                <RoundForm key={r.id} round={r} />
              ))}
            </>
          ) : view === "Settings" ? (
            <>
              <Link className="textlink" href="/password">
                Change password
              </Link>
              <button className="textlink" onClick={() => open("Help")}>
                Studio help
              </button>
            </>
          ) : empty &&
            (view === "Love Letters" ||
              view === "Lovely Souls" ||
              view === "Match Studio") ? (
            <Empty>
              This round is empty. Switch to Spring Bloom to explore fictional
              samples.
            </Empty>
          ) : view === "Love Letters" ? (
            <LetterCards />
          ) : view === "Lovely Souls" ? (
            <>
              <span className="sample">Fictional respondents</span>
              <Profiles />
            </>
          ) : view === "Suggested matches" || view === "Match Studio" ? (
            <>
              <span className="sample">
                Fictional pairs · Select to compare
              </span>
              {suggestions(5)}
            </>
          ) : typeof view === "number" ? (
            <>
              <span className="sample">Fictional comparison</span>
              <Profiles index={view} />
              <p>{pairs[view].note}</p>
              <p>Illustrative alignment score · {pairs[view].score}%</p>
              <button
                className="textlink"
                onClick={() => open("Suggested matches")}
              >
                All sample suggestions
              </button>
            </>
          ) : (
            <>
              <p>{sections[view]}</p>
              <p className="sample">Planned feature · Preview only</p>
            </>
          )}
        </Sheet>
      )}
    </div>
  );
}
