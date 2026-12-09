import { Link } from "react-router-dom";
import { Page, PageHead } from "@/components/site/parts";
import { CONTACT_EMAIL } from "@/lib/site";

const H2 = ({ children }) => <h2 className="text-2xl font-bold tracking-[-0.02em] text-[#1d1d1f]">{children}</h2>;
const P = ({ children }) => <p className="text-[17px] leading-relaxed text-[#515154]">{children}</p>;
const Code = ({ children }) => <code className="block overflow-x-auto rounded-xl bg-[#f5f5f7] px-4 py-3 text-[14px] text-[#1d1d1f]">{children}</code>;
const Steps = ({ items }) => (
  <ol className="list-decimal pl-6 space-y-2 text-[17px] leading-relaxed text-[#515154]">{items.map((s, i) => <li key={i}>{s}</li>)}</ol>
);

const FIXES = [
  ["It says Instracta Author is not allowing Claude yet", "The switch is off. Open File > Add-ins > Connect Claude and turn it on."],
  ["It says Instracta Author is not running, or the connection is refused", "Open the app and load a course. A blank course is fine."],
  ["It worked yesterday and fails today", "The port may have changed. Press Copy the command again, remove the old connection (claude mcp remove instracta-author) and add it again."],
  ["It says the key is wrong (401)", "The key was regenerated. Copy the new command and add it again."],
  ["It is refused (403)", "Claude must run on the same computer as the app. Do not forward the port or run Claude in a container or remote machine."],
  ["Claude Code in WSL cannot connect", "Run Claude Code on Windows itself, or turn on mirrored networking for WSL."],
  ["Windows: Claude Desktop shows no Instracta server after Add to Claude Desktop", "Install the Instracta Author extension (.mcpb file) instead. It works on Windows and macOS."],
  ["The extension is installed but nothing happens", "Open Author, switch on Connect Claude, then quit Claude Desktop fully (check the system tray) and reopen it."],
  ["A long reply is cut off", "Replies are capped at 60,000 characters. Ask Claude to read one slide at a time."],
  ["Adding an image fails", "Very large embedded images are rejected. Use an image file path or a web link."],
  ["Many edits are slow", "Ask Claude to batch its edits into one call."],
  ["Two Claude apps edit the same course", "Connect one at a time. Author has one open course."],
  ["Your course was replaced", "Starting a new course replaces the open one. Save before you ask Claude to start fresh."],
  ["You pasted your key somewhere public", "Press Make a new key in Connect Claude, then re-add the connection."],
  ["Antivirus or company policy blocks it", "Ask IT to allow the app and local loopback connections (127.0.0.1)."],
  ["Claude runs out of room in long sessions", "Give focused tasks, and start a fresh chat for a big build."],
];

export default function HelpConnectClaude() {
  return (
    <Page>
      <PageHead tag="Help" title="Connect Instracta Author to Claude." lead="Let Claude build and edit the course you have open. You watch it happen, undo any step, and publish yourself." />
      <div className="mt-10 max-w-2xl space-y-10">
        <section className="space-y-3">
          <H2>Before you start</H2>
          <Steps items={[
            "Install Instracta Author and open a course (a blank one works).",
            "Choose File > Add-ins > Connect Claude and switch on Allow Claude to control Instracta Author.",
            "Keep Author open while you use Claude. Claude and Author must be on the same computer.",
          ]} />
          <P>Your key stays on your computer. Only apps on this computer that hold the key can connect.</P>
        </section>

        <section className="space-y-3">
          <H2>Claude Desktop (Windows and Mac)</H2>
          <Steps items={[
            "Download the Instracta Author extension (instracta-author.mcpb) from your licence email or from us.",
            "In Claude Desktop, open Settings > Extensions and drag the file in.",
            "Quit Claude Desktop fully, then reopen it.",
            "Ask: “Get my course and tell me what slides it has.”",
          ]} />
          <P>The Add to Claude Desktop button in Author also works on many Macs. If it does nothing for you, use the extension.</P>
        </section>

        <section className="space-y-3">
          <H2>Claude Code</H2>
          <Steps items={[
            "In Connect Claude, press Copy the command under Claude Code.",
            "Paste it in a terminal on the same computer. It looks like this:",
          ]} />
          <Code>claude mcp add --transport http instracta-author http://127.0.0.1:PORT/mcp --header "Authorization: Bearer YOUR_KEY"</Code>
          <Steps items={[
            "Check it with claude mcp list, or type /mcp inside Claude Code.",
            "Ask Claude to call get_course. If your course title appears, you are connected.",
          ]} />
          <P>Add --scope user to use it from any folder.</P>
        </section>

        <section className="space-y-3">
          <H2>If something goes wrong</H2>
          <div className="divide-y divide-black/10 border-y border-black/10">
            {FIXES.map(([q, a]) => (
              <div key={q} className="py-4">
                <p className="text-[17px] font-semibold text-[#1d1d1f]">{q}</p>
                <p className="mt-1 text-[17px] leading-relaxed text-[#515154]">{a}</p>
              </div>
            ))}
          </div>
        </section>

        <p className="text-[17px] text-[#515154]">Still stuck? Email <a className="text-[#1A2B4A] font-medium underline" href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a> with your computer type (Windows or Mac) and what you see. More about the app on the <Link className="text-[#1A2B4A] font-medium underline" to="/author">Instracta Author page</Link>.</p>
      </div>
    </Page>
  );
}
